# Finance Tracker

An offline-first desktop finance tracker built with Tauri, React, and TypeScript.

## Support policy

Phase 1 development targets 64-bit Windows 10 (version 1903 or later) and
Windows 11 with the Evergreen Microsoft Edge WebView2 Runtime available. The
initial release target is Windows; macOS and Linux support remains explicitly
uncommitted until cross-platform security and desktop QA are complete.

The current baseline assumes 4 GB of memory and 250 MB of available storage for
the application and its local data. Distribution format, code signing, and
installer targets are Phase 5 release decisions; this project does not yet ship
an installer.

## Development setup

The project pins Node.js `24.19.0` in [`.nvmrc`](.nvmrc) and Rust `1.98.1` in
[`rust-toolchain.toml`](rust-toolchain.toml). Install those versions before
working on the application.

```powershell
npm install
npm run check
cargo fmt --manifest-path src-tauri/Cargo.toml --check
cargo check --manifest-path src-tauri/Cargo.toml
cargo test --manifest-path src-tauri/Cargo.toml
npm run audit
```

The Rust build compiles and statically links the bundled SQLCipher and OpenSSL sources. A native
C compiler and a complete Perl distribution are therefore required; use Strawberry Perl on
Windows rather than Git for Windows' minimal Perl. To measure the versioned Argon2id profile on
release candidate hardware, run:

```powershell
cargo run --release --manifest-path src-tauri/Cargo.toml --example calibrate_argon2
```

`npm run check` verifies frontend formatting, linting, TypeScript, and the
production Vite build. Run `npm run format` to apply the frontend formatting
rules. `npm run audit` checks shipped dependencies, while `npm run audit:all`
also checks development tooling. CI also runs RustSec's advisory audit; install
`cargo-audit` locally and run `cargo audit --file src-tauri/Cargo.lock` when
performing a Rust dependency review.

## Recommended IDE Setup

- [VS Code](https://code.visualstudio.com/) + [Tauri](https://marketplace.visualstudio.com/items?itemName=tauri-apps.tauri-vscode) + [rust-analyzer](https://marketplace.visualstudio.com/items?itemName=rust-lang.rust-analyzer)

## Instructions for Build and Use

The application is currently a development build. From the repository root,
install the pinned toolchains described above and run:

```powershell
npm install
npm run tauri dev
```

To validate a production frontend build without launching the desktop shell:

```powershell
npm run check
cargo check --manifest-path src-tauri/Cargo.toml
```

On first launch, create a local profile and passphrase. Select the profile and
unlock it to enter the protected workspace. The current workspace supports:

1. Creating, editing, and archiving budgets, categories, and accounts.
2. Recording income, expenses, category splits, and linked account transfers.
3. Reviewing filtered transaction history, derived balances, budget summaries,
   and recent activity; transactions can be reversed with an audit-friendly
   correction entry.
4. Locking the active profile, switching profiles, and selecting System, Light,
   or Dark appearance settings.

The application is offline-first and does not require an account or network
connection. A forgotten profile passphrase cannot currently be recovered by the
application.

## Useful Websites to Learn More

These are the primary technologies and security references used by the project:

- [Tauri 2 documentation](https://v2.tauri.app/)
- [React documentation](https://react.dev/)
- [Rust documentation](https://www.rust-lang.org/learn)
- [SQLite documentation](https://www.sqlite.org/docs.html)
- [Tauri security and capabilities](https://v2.tauri.app/security/)

## Future Work

The following work is planned after the current secure local ledger slice:

- [ ] Expand the Overview screen into a filterable dashboard with budget
      progress, category breakdowns, balance trends, and accessible table
      equivalents backed by Rust reporting queries.
- [ ] Add the deferred transaction edit workflow while preserving immutable
      history and confirmation for history-changing actions.
- [ ] Add portable encrypted `.ftbackup` import through a native file picker,
      including staging, validation, restore warnings, and cleanup.
- [ ] Complete accessibility, threat-model, dependency, performance, and
      cross-platform QA for release readiness.
- [ ] Decide and implement Windows packaging, signing, and installer
      distribution; macOS and Linux support remain uncommitted.

Bank synchronization, collaboration, investment tracking, automatic
categorization, and advanced analytics are outside the initial release scope.
