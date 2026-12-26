<?php

namespace Database\Seeders;

use App\Models\Department;
use App\Models\Employee;
use App\Models\Kpi;
use App\Models\KpiAssignment;
use App\Models\Period;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(DepartmentSeeder::class);
        $sales = Department::where('code', 'SLS')->firstOrFail();
        $marketing = Department::where('code', 'MKT')->firstOrFail();
        $period = Period::create([
            'name' => 'Q1 2026', 'type' => 'QUARTERLY', 'start_date' => '2026-01-01', 'end_date' => '2026-03-31',
            'deadline_input' => '2026-03-20', 'deadline_review' => '2026-03-28', 'status' => 'ACTIVE', 'capping_percent' => 120,
        ]);
        $manager = Employee::create(['name' => 'Dimas Haryanto', 'employee_code' => 'KNJ-001', 'email' => 'dimas@knj.local', 'department_id' => $sales->id, 'position' => 'Sales Manager', 'role' => 'manager']);
        User::create(['name' => $manager->name, 'username' => 'sup123', 'email' => $manager->email, 'password' => Hash::make('password123'), 'role' => 'manager', 'employee_id' => $manager->id]);
        User::create(['name' => 'Rina Kartika', 'username' => 'hr123', 'email' => 'hr@knj.local', 'password' => Hash::make('password123'), 'role' => 'hrd']);
        $kpis = collect([
            ['code' => 'SLS-REV-01', 'name' => 'Pencapaian Target Penjualan', 'unit' => '%', 'kpi_type' => 'MAXIMIZE', 'default_target' => 100, 'default_weight' => 40],
            ['code' => 'SLS-CUS-01', 'name' => 'Kepuasan Pelanggan', 'unit' => '%', 'kpi_type' => 'MAXIMIZE', 'default_target' => 90, 'default_weight' => 30],
            ['code' => 'SLS-ACT-01', 'name' => 'Aktivitas Sales', 'unit' => 'aktivitas', 'kpi_type' => 'MAXIMIZE', 'default_target' => 120, 'default_weight' => 30],
        ])->map(fn ($data) => Kpi::create($data));
        foreach (['Aditya Pratama', 'Sari Wulandari', 'Bima Saputra', 'Nadia Putri', 'Rizky Maulana'] as $index => $name) {
            $email = strtolower(str_replace(' ', '.', $name)).'@knj.local';
            $employee = Employee::create(['name' => $name, 'employee_code' => 'KNJ-'.str_pad($index + 2, 3, '0', STR_PAD_LEFT), 'email' => $email, 'department_id' => $sales->id, 'position' => 'Sales Executive', 'role' => 'employee', 'manager_id' => $manager->id]);
            User::create(['name' => $name, 'username' => 'bar'.(123 + $index), 'email' => $email, 'password' => Hash::make('password123'), 'role' => 'employee', 'employee_id' => $employee->id]);
            foreach ($kpis as $kpi) {
                $actual = [110, 98, 84, 76, 45][$index] * ($kpi->unit === 'aktivitas' ? 1.2 : 1);
                $raw = $actual / $kpi->default_target * 100;
                KpiAssignment::create(['employee_id' => $employee->id, 'period_id' => $period->id, 'kpi_id' => $kpi->id, 'target_value' => $kpi->default_target, 'weight' => $kpi->default_weight, 'actual_value' => $actual, 'score' => round(min($raw, 120) * ($kpi->default_weight / 100), 2), 'status' => $index === 4 ? 'DRAFT' : 'SUBMITTED']);
            }
        }
    }
}
