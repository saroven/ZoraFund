<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** Partial unique indexes so soft-deleted users can re-register. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['email']);
            $table->dropUnique(['google_id']);
        });

        $driver = DB::connection()->getDriverName();

        if (in_array($driver, ['pgsql', 'sqlite'], true)) {
            DB::statement(
                'CREATE UNIQUE INDEX users_email_active_unique
                 ON users (email)
                 WHERE deleted_at IS NULL'
            );
            DB::statement(
                'CREATE UNIQUE INDEX users_google_id_active_unique
                 ON users (google_id)
                 WHERE deleted_at IS NULL AND google_id IS NOT NULL'
            );
        }
    }

    public function down(): void
    {
        $driver = DB::connection()->getDriverName();

        if (in_array($driver, ['pgsql', 'sqlite'], true)) {
            DB::statement('DROP INDEX IF EXISTS users_email_active_unique');
            DB::statement('DROP INDEX IF EXISTS users_google_id_active_unique');
        }

        Schema::table('users', function (Blueprint $table) {
            $table->unique('email');
            $table->unique('google_id');
        });
    }
};
