<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use Illuminate\Http\Request;

class EmployeeController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        return Employee::with(['department', 'manager'])
            ->when($user->role === 'employee', fn ($q) => $q->whereKey($user->employee_id))
            ->when($user->role === 'manager', fn ($q) => $q->where(fn ($e) => $e->where('manager_id', $user->employee_id)->orWhere('id', $user->employee_id)))
            ->when($request->department_id, fn ($q, $v) => $q->where('department_id', $v))
            ->when($request->search, fn ($q, $s) => $q->where('name', 'like', "%$s%"))
            ->orderBy('name')->paginate(50);
    }
    public function store(Request $request)
    {
        $user = $request->user();
        abort_unless($user->role === 'hrd', 403, 'Hanya HR yang bisa menambah pegawai.');
        $data = $request->validate([
            'name' => 'required', 'employee_code' => 'required|unique:employees,employee_code',
            'email' => 'required|email|unique:employees,email', 'department_id' => 'required|exists:departments,id',
            'position' => 'required', 'role' => 'required|in:hrd,manager,employee', 'manager_id' => 'nullable|exists:employees,id',
        ]);
        $employee = Employee::create($data);
        if (! $user = \App\Models\User::where('email', $data['email'])->first()) {
            $user = \App\Models\User::create([
                'name' => $data['name'], 'username' => strtolower($data['role']).$employee->id, 'email' => $data['email'],
                'password' => \Illuminate\Support\Facades\Hash::make('password123'),
                'role' => $data['role'], 'employee_id' => $employee->id,
            ]);
        } else {
            $user->update(['role' => $data['role'], 'employee_id' => $employee->id]);
        }
        \App\Models\AuditLog::create(['user_id' => $request->user()->id, 'action' => 'employee.create', 'target_type' => 'Employee', 'target_id' => $employee->id, 'details' => $data]);
        return response()->json($employee->load('user'), 201);
    }
    public function update(Request $request, Employee $employee)
    {
        $user = $request->user();
        if ($user->role === 'manager') {
            abort_unless((int) $employee->manager_id === (int) $user->employee_id || $employee->id === $user->employee_id, 403, 'Supervisor hanya bisa mengubah anggota tim sendiri.');
        } elseif ($user->role !== 'hrd') {
            abort_unless($employee->id === $user->employee_id, 403, 'Pegawai hanya bisa mengubah dirinya sendiri.');
        }
        $rules = [
            'name' => 'sometimes|required', 'position' => 'sometimes|required',
            'department_id' => 'sometimes|exists:departments,id',
            'manager_id' => 'nullable|exists:employees,id', 'is_active' => 'sometimes|boolean',
            'deactivation_requested' => 'sometimes|boolean',
        ];
        if ($user->role === 'hrd') {
            $rules['role'] = 'sometimes|in:hrd,manager,employee';
        } elseif ($user->role === 'manager') {
            abort_if(request()->input('role') !== null && $request->input('role') !== $employee->role, 403, 'Supervisor tidak bisa mengubah role.');
        }
        $validated = $request->validate($rules);

        if ($user->role === 'manager' && array_key_exists('is_active', $validated)) {
            if (! $validated['is_active']) {
                // Supervisor deactivation requires HR approval
                unset($validated['is_active']);
                $validated['deactivation_requested'] = true;
            } else {
                $validated['deactivation_requested'] = false;
            }
        } elseif ($user->role === 'hrd' && array_key_exists('is_active', $validated)) {
            $validated['deactivation_requested'] = false;
        }

        $before = $employee->only(['name', 'position', 'department_id', 'role', 'manager_id', 'is_active', 'deactivation_requested']);
        $employee->update($validated);
        \App\Models\AuditLog::create(['user_id' => $request->user()->id, 'action' => 'employee.update', 'target_type' => 'Employee', 'target_id' => $employee->id, 'details' => ['before' => $before, 'after' => $employee->fresh()->only(array_keys($before))]]);
        return $employee;
    }
    public function destroy(Request $request, Employee $employee)
    {
        $user = $request->user();
        abort_unless(in_array($user->role, ['hrd', 'manager']), 403, 'Hanya HR atau supervisor yang bisa menghapus pegawai.');
        if ($user->role === 'manager') {
            abort_unless((int) $employee->manager_id === (int) $user->employee_id, 403, 'Supervisor hanya bisa menghapus anggota tim sendiri.');
        }
        abort_if($employee->id === $user->employee_id, 422, 'Tidak bisa menghapus akun Anda sendiri.');
        abort_if($employee->assignments()->exists(), 422, 'Karyawan masih punya KPI historis, tidak bisa dihapus.');
        \App\Models\User::where('employee_id', $employee->id)->delete();
        \App\Models\AuditLog::create(['user_id' => $user->id, 'action' => 'employee.delete', 'target_type' => 'Employee', 'target_id' => $employee->id, 'details' => ['name' => $employee->name]]);
        $employee->delete();
        return response()->noContent();
    }
}
