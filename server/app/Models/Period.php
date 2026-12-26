<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Period extends Model
{
    protected $fillable = ['name', 'type', 'start_date', 'end_date', 'deadline_input', 'deadline_review', 'status', 'capping_percent'];
    protected $casts = ['start_date' => 'date', 'end_date' => 'date', 'deadline_input' => 'date', 'deadline_review' => 'date'];
    public function assignments() { return $this->hasMany(KpiAssignment::class); }
}
