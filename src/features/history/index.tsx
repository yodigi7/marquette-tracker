import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { CycleResult, Forecast } from "@/core/engine/types";
import { useAppStore } from "@/core/store/useAppStore";
import { cn } from "@/lib/utils";
import { FERTILITY_FORECAST_VISUAL, FERTILITY_TEXT_VISUALS } from "@/lib/fertility-visuals";
import { Link, useNavigate } from "react-router";

export function HistoryView() {
  const output = useAppStore((s) => s.output);
  const algorithmEnabled = useAppStore((s) => s.settings.algorithmEnabled);
  const forecast = output?.forecast ?? null;
  const cycleRows = output?.cycles ?? [];

  return (
    <div className="mx-auto w-full max-w-lg space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">History</h2>
        <div className="flex items-center gap-2">
          {/* A sibling of the table, never inside it: the whole-row control below navigates to a cycle's
              own chart and a control nested in those rows would swallow it. Named "Print", not
              "export" — the word belongs to the file exports in Settings, and reusing it is what made
              this document unfindable the first time. */}
          {cycleRows.length > 0 ? (
            <Button asChild variant="outline" size="sm">
              <Link to="/instructor-chart" data-testid="history-instructor-chart">
                Print instructor chart
              </Link>
            </Button>
          ) : null}
          <Button asChild variant="outline" size="sm">
            <Link to="/cycle-compare">Compare cycles</Link>
          </Button>
        </div>
      </div>
      {algorithmEnabled ? (
        <>
          <ForecastPanel forecast={forecast} cycles={cycleRows} />
          <CycleStats results={cycleRows} forecast={forecast} />
        </>
      ) : (
        <LoggingOnlyCard />
      )}
      <CycleTable results={cycleRows} showDerived={algorithmEnabled} />
    </div>
  );
}

function LoggingOnlyCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">History</CardTitle>
      </CardHeader>
      <CardContent>
        <p
          data-testid="history-logging-only"
          className={cn("text-sm", FERTILITY_TEXT_VISUALS.muted)}
        >
          Algorithm is off — logged cycle information remains available, but predictions and derived
          summaries are hidden.
        </p>
      </CardContent>
    </Card>
  );
}

function ForecastPanel({ forecast, cycles }: { forecast: Forecast | null; cycles: CycleResult[] }) {
  // Both reconciliation kinds mean the same thing at a glance from here: this cycle's recorded
  // data and its computed window disagree, or the cycle is unfinished past that window.
  // Deliberately only those two. `no-peak-end` and `high-run` report a fact about the readings
  // without contradicting anything, and a cycle can carry either in any cycle number, so counting
  // them would put this notice on screen for ordinary cycles.
  const reconciledCycles = cycles.filter((cycle) =>
    cycle.warnings.some(
      (w) =>
        w.kind === "monitor-evidence-outside-window" || w.kind === "open-cycle-past-window-end",
    ),
  ).length;

  if (!forecast) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Predicted</CardTitle>
        </CardHeader>
        <CardContent>
          <p className={cn("text-sm", FERTILITY_TEXT_VISUALS.muted)}>
            Not enough data yet. Complete a cycle to see predictions.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle
          className={cn("flex items-center gap-2 text-base", FERTILITY_FORECAST_VISUAL.text)}
        >
          Predicted
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Next period start" value={forecast.expectedPeriodStart} />
          <Stat
            label="Next fertile window"
            value={`${forecast.nextFertileWindow.begin} → ${forecast.nextFertileWindow.end}`}
          />
        </div>
        {forecast.assumedLastPeakDay !== null && (
          <p
            data-testid="history-assumed-peak"
            className={cn("text-xs", FERTILITY_FORECAST_VISUAL.text)}
          >
            Predicted end assumes one more Peak around cycle day {forecast.assumedLastPeakDay}.
          </p>
        )}
        <Stat
          label="Based on"
          value={`${forecast.basedOnCycles} cycle${forecast.basedOnCycles === 1 ? "" : "s"}`}
        />
        <p className={cn("text-xs", FERTILITY_TEXT_VISUALS.muted)}>
          Predicted dates use the median of your last {forecast.lookbackWindow} completed cycle
          {forecast.lookbackWindow === 1 ? "" : "s"} — as many as you have on record, up to your
          configured window of {forecast.configuredLookbackWindow}. The median is used so a single
          atypical cycle does not shift every date. The averages above are shown for reference and
          are not what produces them.
        </p>
        {forecast.outOfBandCount >= 2 && (
          <p className={cn("text-xs", FERTILITY_TEXT_VISUALS.warning)}>
            {forecast.outOfBandCount} cycles fell outside the 21–42 day band. Consider consulting a
            Marquette-certified instructor.
          </p>
        )}
        {reconciledCycles > 0 && (
          <p
            data-testid="history-reconciliation-warning"
            className={cn("text-xs", FERTILITY_TEXT_VISUALS.warning)}
          >
            {reconciledCycles === 1 ? "1 cycle has" : `${reconciledCycles} cycles have`} a monitor
            reading that falls outside the computed window, or are still in progress past it. Open
            the Status view to see which.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function CycleStats({ results, forecast }: { results: CycleResult[]; forecast: Forecast | null }) {
  const fertileTotals = results.map(countFertileDays);
  const total = fertileTotals.reduce((sum, n) => sum + n, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Cycle stats</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Stat label="Avg length" value={forecast ? `${forecast.meanLength} days` : "—"} />
          <Stat label="Median length" value={forecast ? `${forecast.medianLength} days` : "—"} />
          <Stat
            label="Range"
            value={forecast ? `${forecast.earliestLength}–${forecast.latestLength}` : "—"}
          />
          <Stat
            label="Peak day range"
            value={
              forecast && forecast.firstPeakDayEarliest > 0
                ? `day ${forecast.firstPeakDayEarliest}–${forecast.firstPeakDayLatest}`
                : "—"
            }
          />
          <Stat
            label="Fertile days"
            value={`${total} (avg ${fertileTotals.length ? (total / fertileTotals.length).toFixed(1) : 0})`}
          />
        </div>
      </CardContent>
    </Card>
  );
}

function CycleTable({ results, showDerived }: { results: CycleResult[]; showDerived: boolean }) {
  const navigate = useNavigate();

  if (results.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Cycles</CardTitle>
        </CardHeader>
        <CardContent>
          <p className={cn("text-sm", FERTILITY_TEXT_VISUALS.muted)}>No cycles logged yet.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Cycles</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Cycle</TableHead>
              <TableHead>Day 1</TableHead>
              <TableHead>Length</TableHead>
              {showDerived && <TableHead>Peak day</TableHead>}
              {showDerived && <TableHead>Fertile days</TableHead>}
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {results.map((result) => (
              <TableRow
                key={result.cycleId}
                onClick={() => navigate(`/cycle/${result.cycleId}`)}
                className="cursor-pointer"
              >
                <TableCell>
                  <Link
                    to={`/cycle/${result.cycleId}`}
                    aria-label={`Cycle ${result.cycleNo}, Day 1 ${result.day1}`}
                    className="font-medium text-fertility-body underline underline-offset-4"
                  >
                    {result.cycleNo}
                  </Link>
                </TableCell>
                <TableCell>{result.day1}</TableCell>
                <TableCell>{result.length ?? "open"}</TableCell>
                {showDerived && <TableCell>{peakDayCell(result)}</TableCell>}
                {showDerived && <TableCell>{countFertileDays(result)}</TableCell>}
                <TableCell>
                  {result.length === null ? (
                    <Badge variant="secondary">Open</Badge>
                  ) : (
                    <Badge variant="outline">Closed</Badge>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function countFertileDays(result: CycleResult): number {
  return result.days.filter((d) => d.status === "fertile").length;
}

/**
 * A cycle's Peak day and, when it holds more than one reading, the one its window end came from.
 *
 * A monitor shows Peak for a minimum of two days, so naming one day as though it were the whole story
 * hides the reading the end was measured from. Both are named with their jobs rather than shown as a
 * range, because a range reads as "ovulation happened somewhere in here" — the single-day estimate the
 * Peak-day rules rule out. The count is only computed when the two differ, so a single-reading cycle
 * is not given a clause it does not need.
 */
function peakDayCell(result: CycleResult): string {
  const { firstPeakDay, lastPeakDay } = result;
  if (firstPeakDay === null) {
    return "—";
  }
  if (firstPeakDay === lastPeakDay) {
    return `day ${firstPeakDay}`;
  }
  return `day ${firstPeakDay} (end from ${lastPeakDay})`;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className={cn("text-[11px] font-medium", FERTILITY_TEXT_VISUALS.muted)}>{label}</p>
      <p className={cn("text-sm", FERTILITY_TEXT_VISUALS.body)}>{value}</p>
    </div>
  );
}
