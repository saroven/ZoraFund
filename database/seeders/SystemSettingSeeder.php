<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class SystemSettingSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $settings = [
            // General
            [
                'key' => 'site_name',
                'value' => 'Personal Wealth Manager',
                'default_value' => 'Personal Wealth Manager',
                'type' => 'string',
                'group' => 'general',
                'label' => 'Application Name',
                'description' => 'Public facing platform title used in navigation and headers.',
                'options' => null,
                'rules' => 'required|string|max:100',
                'is_public' => true,
            ],
            [
                'key' => 'support_email',
                'value' => 'support@zorafund.test',
                'default_value' => 'support@zorafund.test',
                'type' => 'string',
                'group' => 'general',
                'label' => 'Support Email',
                'description' => 'Primary system support email address for user inquiries.',
                'options' => null,
                'rules' => 'required|email',
                'is_public' => true,
            ],
            [
                'key' => 'allow_registration',
                'value' => 'true',
                'default_value' => 'true',
                'type' => 'boolean',
                'group' => 'general',
                'label' => 'Allow New User Registration',
                'description' => 'Toggle whether new visitors can create accounts on the platform.',
                'options' => null,
                'rules' => 'required|boolean',
                'is_public' => true,
            ],

            // Security
            [
                'key' => 'session_lifetime_minutes',
                'value' => '120',
                'default_value' => '120',
                'type' => 'integer',
                'group' => 'security',
                'label' => 'Session Timeout (Minutes)',
                'description' => 'Duration of inactivity before user sessions automatically expire.',
                'options' => null,
                'rules' => 'required|integer|min:15|max:1440',
                'is_public' => false,
            ],
            [
                'key' => 'max_login_attempts',
                'value' => '5',
                'default_value' => '5',
                'type' => 'integer',
                'group' => 'security',
                'label' => 'Max Login Attempts',
                'description' => 'Maximum failed authentication attempts allowed before temporary lockout.',
                'options' => null,
                'rules' => 'required|integer|min:3|max:20',
                'is_public' => false,
            ],
            [
                'key' => 'force_email_verification',
                'value' => 'false',
                'default_value' => 'false',
                'type' => 'boolean',
                'group' => 'security',
                'label' => 'Enforce Email Verification',
                'description' => 'Require new registered users to verify their email before accessing feature modules.',
                'options' => null,
                'rules' => 'required|boolean',
                'is_public' => true,
            ],

            // Maintenance
            [
                'key' => 'system_status',
                'value' => 'operational',
                'default_value' => 'operational',
                'type' => 'select',
                'group' => 'maintenance',
                'label' => 'System Operational Status',
                'description' => 'Overall system status indicator shown on health dashboards and status pages.',
                'options' => json_encode([
                    ['value' => 'operational', 'label' => 'Operational'],
                    ['value' => 'degraded', 'label' => 'Degraded Performance'],
                    ['value' => 'maintenance', 'label' => 'Scheduled Maintenance'],
                ]),
                'rules' => 'required|in:operational,degraded,maintenance',
                'is_public' => true,
            ],
            [
                'key' => 'maintenance_message',
                'value' => 'System is operating normally.',
                'default_value' => 'System is operating normally.',
                'type' => 'string',
                'group' => 'maintenance',
                'label' => 'Status Banner Message',
                'description' => 'Custom message displayed during degraded performance or maintenance windows.',
                'options' => null,
                'rules' => 'nullable|string|max:255',
                'is_public' => true,
            ],

            // Announcements
            [
                'key' => 'announcement_enabled',
                'value' => 'false',
                'default_value' => 'false',
                'type' => 'boolean',
                'group' => 'announcements',
                'label' => 'Enable Announcement Banner',
                'description' => 'Toggle display of a site-wide top announcement banner for all users.',
                'options' => null,
                'rules' => 'required|boolean',
                'is_public' => true,
            ],
            [
                'key' => 'announcement_text',
                'value' => 'Welcome to Personal Wealth Manager! Schedule your tax review before quarter-end.',
                'default_value' => 'Welcome to Personal Wealth Manager! Schedule your tax review before quarter-end.',
                'type' => 'string',
                'group' => 'announcements',
                'label' => 'Announcement Text',
                'description' => 'Headline text displayed inside the top announcement banner.',
                'options' => null,
                'rules' => 'nullable|string|max:255',
                'is_public' => true,
            ],
            [
                'key' => 'announcement_type',
                'value' => 'info',
                'default_value' => 'info',
                'type' => 'select',
                'group' => 'announcements',
                'label' => 'Banner Theme Style',
                'description' => 'Color theme and visual severity for the announcement banner.',
                'options' => json_encode([
                    ['value' => 'info', 'label' => 'Info (Blue/Slate)'],
                    ['value' => 'warning', 'label' => 'Warning (Amber)'],
                    ['value' => 'danger', 'label' => 'Alert (Red)'],
                    ['value' => 'success', 'label' => 'Notice (Emerald)'],
                ]),
                'rules' => 'required|in:info,warning,danger,success',
                'is_public' => true,
            ],
            [
                'key' => 'announcement_dismissible',
                'value' => 'true',
                'default_value' => 'true',
                'type' => 'boolean',
                'group' => 'announcements',
                'label' => 'User Dismissible',
                'description' => 'Allow users to close and hide the banner for their active session.',
                'options' => null,
                'rules' => 'required|boolean',
                'is_public' => true,
            ],
        ];

        foreach ($settings as $setting) {
            DB::table('system_settings')->updateOrInsert(
                ['key' => $setting['key']],
                array_merge($setting, [
                    'created_at' => now(),
                    'updated_at' => now(),
                ])
            );
        }
    }
}
