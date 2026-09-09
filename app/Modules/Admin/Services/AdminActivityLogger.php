<?php

namespace App\Modules\Admin\Services;

use App\Modules\Admin\Models\AdminActivityLog;
use Illuminate\Http\Request;

class AdminActivityLogger
{
    /**
     * Log an admin action taking explicit request context.
     */
    public function log(Request $request, string $action, ?string $targetType = null, ?string $targetId = null, array $details = []): AdminActivityLog
    {
        $log = new AdminActivityLog();
        $log->admin_user_id = $request->user()?->id;
        $log->action = $action;
        $log->target_type = $targetType;
        $log->target_id = $targetId;
        $log->details = $details;
        $log->ip_address = $request->ip();
        $log->user_agent = $request->userAgent();
        $log->save();

        return $log;
    }
}
