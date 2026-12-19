# Bump dependencies, do not force nested versions

When a dependency tree carries a security advisory, the fix is to move the direct dependency — taking a
new major when that is the only release that carries the patch, and only for build and test tooling, which
never reaches the user. A `pnpm.overrides` entry is not the fix. The tool is available and it would turn
the scan green today; that is exactly the temptation this record exists to answer.

An override re-introduces a version the parent package did not choose and has not tested against. It is
invisible once written — the lockfile stops showing which parent is still behind, so the pin outlives the
reason for it and no one sees the parent finally adopt the patch. The alternative is a scanner that stays
red for a package we have already done everything we can about, which is the honest state: the exposure
is the maintainer's to close.

So an advisory whose parent has no fixed release stays flagged and goes on a waiting list until that
maintainer ships one. We revisit the list when a dependency is bumped. The cost we accept: the scan reads
as unfixed for as long as that takes, and a package we cannot fix looks the same as one we have not got to
yet. The ticket tracks the difference; the scan cannot.

The narrow exception is a package that ships inside what the user runs, where waiting leaves a real
exposure to a real person. Nothing in the tree meets that today. Should something, this record is what
would have to be revisited — deliberately, and not by quietly adding an override.
