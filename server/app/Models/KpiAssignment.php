<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class KpiAssignment extends Model
{
    protected $table = 'kpi_assignments';
    protected $fillable = ['employee_id', 'period_id', 'kpi_id', 'target_value', 'weight', 'actual_value', 'score', 'status', 'note'];
    protected $casts = ['target_value' => 'float', 'weight' => 'float', 'actual_value' => 'float', 'score' => 'float'];

    public function employee() { return $this->belongsTo(Employee::class); }
    public function period() { return $this->belongsTo(Period::class); }
    public function kpi() { return $this->belongsTo(Kpi::class, 'kpi_id'); }
    public function attachments() { return $this->hasMany(Attachment::class); }
}
