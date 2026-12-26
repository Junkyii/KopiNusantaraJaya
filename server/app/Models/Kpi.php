<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Kpi extends Model
{
    protected $table = 'kpis';
    protected $fillable = ['code', 'name', 'description', 'unit', 'kpi_type', 'default_target', 'default_weight', 'is_active', 'category', 'frequency'];
    public function assignments() { return $this->hasMany(KpiAssignment::class, 'kpi_id'); }
}
