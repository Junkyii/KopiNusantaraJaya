<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ReportController;
use App\Models\AuditLog;
use Illuminate\Http\Request;

Route::post('/auth/login', [AuthController::class, 'login']);
Route::get('/health', fn () => ['status' => 'ok', 'app' => 'KPIsys']);
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/dashboard', [DashboardController::class, 'index']);
    Route::get('/reports/rekap', [ReportController::class, 'rekap']);
    Route::get('/audits', function (Request $request) {
        abort_unless($request->user()->role === 'hrd', 403, 'Audit hanya bisa diakses HR.');
        return AuditLog::with('user')->orderByDesc('created_at')->limit(200)->get();
    });
    Route::apiResource('periods', 'App\\Http\\Controllers\\PeriodController');
    Route::apiResource('departments', 'App\\Http\\Controllers\\DepartmentController');
    Route::apiResource('employees', 'App\\Http\\Controllers\\EmployeeController');
    Route::apiResource('kpis', 'App\\Http\\Controllers\\KpiController');
    Route::apiResource('assignments', 'App\\Http\\Controllers\\KpiAssignmentController');
    Route::apiResource('attendances', 'App\\Http\\Controllers\\AttendanceController')->only(['index', 'store', 'destroy']);
    Route::post('/assignments/{assignment}/attachments', function (Request $request, \App\Models\KpiAssignment $assignment) {
        $request->validate(['file' => 'required|file|max:5120']);
        $path = $request->file('file')->store('attachments');
        $attachment = $assignment->attachments()->create([
            'path' => $path,
            'file_name' => $request->file('file')->getClientOriginalName(),
        ]);
        \App\Models\AuditLog::create(['user_id' => $request->user()->id, 'action' => 'attachment.create', 'target_type' => 'KpiAssignment', 'target_id' => $assignment->id, 'details' => ['file' => $attachment->file_name]]);
        return response()->json($attachment, 201);
    });
});
