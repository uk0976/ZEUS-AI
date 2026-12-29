"""Stage 3 core schema, pgvector extension, and Row Level Security policies.

Revision ID: 0001_stage3_core
Revises:
Create Date: 2026-12-29
"""

from alembic import op
import sqlalchemy as sa

revision = "0001_stage3_core"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Enable pgvector for Stage 6 RAG (embedding dimension deferred until Stage 6 model selection)
    op.execute("CREATE EXTENSION IF NOT EXISTS vector;")

    op.create_table(
        "profiles",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("display_name", sa.String(length=120), nullable=True),
        sa.Column("avatar_url", sa.Text(), nullable=True),
        sa.Column("role", sa.String(length=32), nullable=False, server_default="user"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_table(
        "knowledge_spaces",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=160), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_knowledge_spaces_user_updated", "knowledge_spaces", ["user_id", "updated_at"])

    op.create_table(
        "conversations",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("knowledge_space_id", sa.Uuid(), nullable=True),
        sa.Column("title", sa.String(length=200), nullable=False, server_default="New Chat"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.ForeignKeyConstraint(["knowledge_space_id"], ["knowledge_spaces.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_conversations_user_updated", "conversations", ["user_id", "updated_at"])

    op.create_table(
        "messages",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("conversation_id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("role", sa.String(length=32), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("model", sa.String(length=120), nullable=True),
        sa.Column("provider", sa.String(length=64), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.ForeignKeyConstraint(["conversation_id"], ["conversations.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_messages_conv_created", "messages", ["conversation_id", "created_at"])
    op.create_index("ix_messages_user_created", "messages", ["user_id", "created_at"])

    op.create_table(
        "uploaded_files",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("knowledge_space_id", sa.Uuid(), nullable=True),
        sa.Column("filename", sa.String(length=255), nullable=False),
        sa.Column("storage_path", sa.String(length=512), nullable=False),
        sa.Column("mime_type", sa.String(length=128), nullable=False),
        sa.Column("file_size", sa.BigInteger(), nullable=False),
        sa.Column("processing_status", sa.String(length=32), nullable=False, server_default="pending"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.ForeignKeyConstraint(["knowledge_space_id"], ["knowledge_spaces.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("storage_path"),
    )
    op.create_index("ix_uploaded_files_user_created", "uploaded_files", ["user_id", "created_at"])

    op.create_table(
        "user_memory",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("memory_content", sa.Text(), nullable=False),
        sa.Column("memory_type", sa.String(length=32), nullable=False, server_default="preference"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_user_memory_user_updated", "user_memory", ["user_id", "updated_at"])

    # Enable & force Row Level Security on all user-owned tables
    for table in (
        "profiles",
        "knowledge_spaces",
        "conversations",
        "messages",
        "uploaded_files",
        "user_memory",
    ):
        op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY;")
        op.execute(f"ALTER TABLE {table} FORCE ROW LEVEL SECURITY;")

    op.execute(
        """
        CREATE POLICY "profiles_owner_all" ON profiles
        FOR ALL USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
        """
    )
    op.execute(
        """
        CREATE POLICY "knowledge_spaces_owner_all" ON knowledge_spaces
        FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
        """
    )
    op.execute(
        """
        CREATE POLICY "conversations_owner_all" ON conversations
        FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
        """
    )
    op.execute(
        """
        CREATE POLICY "messages_owner_all" ON messages
        FOR ALL
        USING (
            auth.uid() = user_id
            AND EXISTS (
                SELECT 1 FROM conversations c
                WHERE c.id = messages.conversation_id AND c.user_id = auth.uid()
            )
        )
        WITH CHECK (
            auth.uid() = user_id
            AND EXISTS (
                SELECT 1 FROM conversations c
                WHERE c.id = messages.conversation_id AND c.user_id = auth.uid()
            )
        );
        """
    )
    op.execute(
        """
        CREATE POLICY "uploaded_files_owner_all" ON uploaded_files
        FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
        """
    )
    op.execute(
        """
        CREATE POLICY "user_memory_owner_all" ON user_memory
        FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
        """
    )


def downgrade() -> None:
    op.drop_table("user_memory")
    op.drop_table("uploaded_files")
    op.drop_table("messages")
    op.drop_table("conversations")
    op.drop_table("knowledge_spaces")
    op.drop_table("profiles")
