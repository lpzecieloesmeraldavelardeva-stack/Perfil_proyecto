<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class PerfilController extends Controller
{
    public function subirFoto(Request $r)
    {
        $r->validate(['foto' => 'required|image|mimes:jpg,jpeg,png,webp|max:2048']);
        $u = $r->user();

        if ($u->foto) Storage::disk('public')->delete($u->foto);
        $u->foto = $r->file('foto')->store('fotos', 'public');
        $u->save();

        return response()->json(['foto' => '/storage/' . $u->foto]);
    }

    public function quitarFoto(Request $r)
    {
        $u = $r->user();
        if ($u->foto) Storage::disk('public')->delete($u->foto);
        $u->foto = null;
        $u->save();

        return response()->json(['foto' => null]);
    }
}
