"""encuesta en persona

Revision ID: 8b1c1fbbc659
Revises: f5d90bd8a94b
Create Date: 2026-12-04 14:28:23.956863
"""

from collections.abc import Sequence

from alembic import op

revision: str = "8b1c1fbbc659"
down_revision: str | None = "f5d90bd8a94b"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # ALTER TYPE … ADD VALUE no puede correr dentro de una transacción que luego use el valor.
    with op.get_context().autocommit_block():
        op.execute("ALTER TYPE survey_channel ADD VALUE IF NOT EXISTS 'in_person'")


def downgrade() -> None:
    # Postgres no permite quitar un valor de un enum; las filas «in_person» quedarían huérfanas.
    op.execute("DELETE FROM patient_surveys WHERE channel = 'in_person'")
