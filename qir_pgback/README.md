# PGBack

PGBack (`qir_pgback`) is a collection of Python and shell command scripts that manages PostgreSQL database backups, global object preservation, scheduled/emergency backup loops, and automated restorations. It comprises part of the `QIR` operational routines of the **Pointel** information platform and serves as a utility for **Qinpel** (*Quick Interface to Power Intelligence*).

## Prerequisites

* **Python 3** (standard library only)
* **PostgreSQL client tools** available on `PATH`: `psql`, `pg_dump`, `pg_dumpall`, and `pg_restore`
* Non-interactive authentication configured for the `postgres` user (for example, `.pgpass` / `pgpass.conf` or `PGPASSWORD`)

## Environment Variables ([`env_vars.txt`](./env_vars.txt))

* `QIR_PGBACK_DATA` (**required**): Base directory where backups are stored under `<QIR_PGBACK_DATA>/data/<group>/` ([`utils.py`](./utils.py)).
* `QIR_PGBACK_HOST` (optional): Target PostgreSQL host for automated scripts (`autobackup.py` defaults to `pointel.pointto.us`; `automagic.py` defaults to `localhost`).
* `QIR_PGBACK_ENTRY` (optional): Script invoked by [`entry.sh`](./entry.sh) (`py $QIR_PGBACK_ENTRY`).

## Backup Storage & Rotation

Backups are stored under `<QIR_PGBACK_DATA>/data/<group>/` (groups: `periodically` or `emergency`) indexed by weekday (`0` = Monday through `6` = Sunday):

* **Global objects**: `globals-<week>.bkp` (`pg_dumpall --clean -U postgres -v --globals-only`)
* **Non-system databases** (excluding `postgres` and `template*`): `db-<dbname>-<week>.bkp` (`pg_dump -U postgres --format tar --blobs --encoding UTF8 --verbose`)

**Safe rotation**: Each dump is written to `*-new.bkp` first. On success (`exit code 0`), any existing `*-old.bkp` is deleted, the previous `*.bkp` is renamed to `*-old.bkp`, and `*-new.bkp` is moved into place. If a dump fails, the temporary `*-new.bkp` is removed without overwriting the last valid backup.

## Scripts & Services

* **Manual Backup** ([`backup.py`](./backup.py) / [`backup.sh`](./backup.sh)): Interactive prompts for `Host` (default `localhost`), `Week` (`0`–`6`, default current weekday), and `Group` (`periodically` | `emergency`, default `periodically`), backing up globals and all user databases.
* **Manual Restore** ([`restore.py`](./restore.py) / [`restore.sh`](./restore.sh)): Interactive prompts for target `Host`, backup `Week`, and `Group` with an explicit `(y/N)` confirmation. Restores `globals-<week>.bkp` via `psql -f`, then drops, recreates, and restores each matching `db-<dbname>-<week>.bkp` via `pg_restore --format tar -v`.
  > **Caution:** Restoring drops and recreates matching databases on the target host.
* **Periodic Backup Daemon** ([`autobackup.py`](./autobackup.py) / [`autobackup.sh`](./autobackup.sh) / [`autobackup-launch.sh`](./autobackup-launch.sh)): Runs continuously, performing `periodically` backups every **5 hours** (`300` minutes).
* **Periodic + Offline Emergency Daemon** ([`automagic.py`](./automagic.py) / [`automagic.sh`](./automagic.sh) / [`automagic-launch.sh`](./automagic-launch.sh)): Runs continuously, performing `periodically` backups every **1 hour** (`60` minutes) and checking internet connectivity (`HEAD www.google.com`) every minute — triggering an `emergency` backup whenever internet access is lost.
* **Utilities & Entrypoint**: [`utils.py`](./utils.py) provides backup folder/path helpers; [`entry.sh`](./entry.sh) runs `py $QIR_PGBACK_ENTRY`.
* **Systemd Service** ([`autobackup.service`](./autobackup.service)): Sample systemd unit starting `/home/pointel/autobackup-launch.sh` after `network.target` and `syslog.target` with `QIR_PGBACK_DATA=/home/pointel/pgbacked` (customize paths and environment variables for your host).

## License

Licensed under the GNU Lesser General Public License v3.0 (`LGPL-3.0-only`). See [LICENSE.txt](./LICENSE.txt) for details.
