<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Employee extends Model
{
    protected $fillable = ['name', 'employee_code', 'email', 'department_id', 'position', 'role', 'manager_id', 'is_active', 'deactivation_requested'];
    protected $casts = ['is_active' => 'boolean', 'deactivation_requested' => 'boolean'];
    public function department() { return $this->belongsTo(Department::class); }
    public function manager() { return $this->belongsTo(Employee::class, 'manager_id'); }
    public function team() { return $this->hasMany(Employee::class, 'manager_id'); }
    public function assignments() { return $this->hasMany(KpiAssignment::class); }
    public function user() { return $this->hasOne(User::class); }
}
