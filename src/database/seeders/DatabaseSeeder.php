<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $disciplinas = [
            ['Atletismo', 'Individual'], ['Natación', 'Individual'], ['Fútbol', 'Equipo'],
            ['Ciclismo', 'Individual'], ['Taekwondo', 'Combate'],
        ];
        foreach ($disciplinas as [$nombre, $tipo]) {
            DB::table('disciplinas')->updateOrInsert(['nombre' => $nombre], ['tipo' => $tipo]);
        }

        // Administrador inicial (cambia la contraseña cuando entres al sistema)
        if (!DB::table('usuarios')->where('correo', 'admin@apoyo.bo')->exists()) {
            $id = DB::table('usuarios')->insertGetId([
                'nombre' => 'Administrador',
                'correo' => 'admin@apoyo.bo',
                'contrasena' => Hash::make('Admin12345'),
                'rol' => 'administrador',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            DB::table('administradores')->insert(['usuario_id' => $id, 'nivel_acceso' => 1]);
        }
    }
}
