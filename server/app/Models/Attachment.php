<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Attachment extends Model
{
    protected $fillable = ['assignment_id', 'file_name', 'path'];
    public function assignment() { return $this->belongsTo(KpiAssignment::class); }
}
