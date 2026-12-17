# QirApes

QirApes (*Qinpel Routines for Applications on Events of Specials*) is a Python / Poetry collection of client-specific operational database routines for special or periodic business events on the **Qinpel** / **Pointel** information platform, such as batch PostgreSQL price-table recalculations and product-group price updates.

## Environment Configuration

All scripts connect to PostgreSQL via `psycopg2` using the `QIR_DTCASE_LINK` environment variable (standard PostgreSQL URI or libpq connection string).

## Client Routines ([`Clients/`](./Clients))

### Incorpel ([`Clients/Incorpel`](./Clients/Incorpel))

* [`test_connection.py`](./Clients/Incorpel/test_connection.py): Connects to `QIR_DTCASE_LINK` and prints the PostgreSQL server version (`SELECT version()`).
* [`update_groups.py`](./Clients/Incorpel/update_groups.py): Applies configured multipliers (`PriceGroupChange`) to prices in `precos` matched by price table, product `grupo`, and `subgrupo`.
* [`recreate_tables.py`](./Clients/Incorpel/recreate_tables.py): Recalculates derived price tables in `precos` from origin tables (`PriceTableChange`) using multipliers and/or fixed additions filtered by product origin (`BOTH`, `FABRICATION` / `'F'`, `RESALE` / `'R'`).
* [`Archive/`](./Clients/Incorpel/Archive): Date-stamped snapshots of previous special-event routines (`2023-01-01`, `2023-01-07`, `2023-01-10`).

## Project Structure

* [`pyproject.toml`](./pyproject.toml) and `poetry.lock`: Poetry dependencies (`python ^3.10`, `psycopg2 ^2.9.3`, dev dependency `autopep8`)
* [`poetry.toml`](./poetry.toml): Configures in-project virtual environments (`virtualenvs.in-project = true`)
* [`Clients/`](./Clients): Per-client scripts and historical archives

## Setup & Usage

### Prerequisites

* **Python 3.10+** and **Poetry**

### Install Dependencies

Run from inside `qir_apes/`:

```bash
poetry install
```

### Run Scripts

Set `QIR_DTCASE_LINK` before running any routine:

```powershell
# PowerShell
$env:QIR_DTCASE_LINK = "postgresql://user:password@host:5432/database"
```

```bash
# Bash
export QIR_DTCASE_LINK="postgresql://user:password@host:5432/database"
```

Test database connectivity first and then execute the desired routine:

```bash
poetry run python Clients/Incorpel/test_connection.py
poetry run python Clients/Incorpel/update_groups.py
poetry run python Clients/Incorpel/recreate_tables.py
```

> **Note:** `update_groups.py` and `recreate_tables.py` directly mutate rows in `precos` (`DELETE` / `INSERT`). Verify `QIR_DTCASE_LINK` and take a database backup (for example, using [`qir_pgback`](../qir_pgback)) before running them.

## License

Licensed under the GNU Lesser General Public License v3.0 (`LGPL-3.0-only`). See [LICENSE.txt](./LICENSE.txt) for details.
