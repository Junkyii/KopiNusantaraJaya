<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\User;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $creds = $request->validate(['username' => 'required|string', 'password' => 'required']);
        $user = User::where('username', $creds['username'])->first();
        if (! $user || ! \Illuminate\Support\Facades\Hash::check($creds['password'], $user->password)) {
            return response()->json(['message' => 'Username atau password salah.'], 401);
        }
        $user->tokens()->delete();
        $token = $user->createToken('kpisy')->plainTextToken;
        return response()->json([
            'token' => $token,
            'user' => $user->only(['id', 'name', 'username', 'email', 'role', 'employee_id']),
            'message' => 'Login berhasil.',
        ]);
    }
    public function me(Request $request)
    {
        $user = $request->user();
        return response()->json($user->only(['id', 'name', 'email', 'role', 'employee_id']));
    }
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();
        return response()->json(['message' => 'Sampai jumpa.']);
    }
}
