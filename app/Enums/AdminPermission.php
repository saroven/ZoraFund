<?php

namespace App\Enums;

enum AdminPermission: string
{
    case VIEW_ADMIN_PANEL = 'view-admin-panel';
    case VIEW_USERS = 'view-users';
    case SUSPEND_USERS = 'suspend-users';
    case DELETE_USERS = 'delete-users';
    case MANAGE_SUBSCRIPTIONS = 'manage-subscriptions';
    case VIEW_ACTIVITY_LOGS = 'view-activity-logs';
    case VIEW_SYSTEM_HEALTH = 'view-system-health';
    case MANAGE_SETTINGS = 'manage-settings';
}
