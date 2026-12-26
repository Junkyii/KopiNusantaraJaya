<?php

namespace Database\Seeders;

use App\Models\Department;
use Illuminate\Database\Seeder;

class DepartmentSeeder extends Seeder
{
    public function run(): void
    {
        $departments = [
            ['code' => 'BAR', 'name' => 'Bar & Beverage (Barista)'],
            ['code' => 'RST', 'name' => 'Roastery & Produksi'],
            ['code' => 'QCC', 'name' => 'Quality Control & Cupping'],
            ['code' => 'KTC', 'name' => 'Kitchen & Pastry'],
            ['code' => 'OPS', 'name' => 'Operasional Outlet'],
            ['code' => 'SUP', 'name' => 'Supply Chain & Gudang'],
            ['code' => 'SLS', 'name' => 'Sales & Commercial'],
            ['code' => 'MKT', 'name' => 'Marketing & Branding'],
        ];

        foreach ($departments as $dept) {
            Department::firstOrCreate(['code' => $dept['code']], ['name' => $dept['name']]);
        }
    }
}
