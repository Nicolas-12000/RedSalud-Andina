"use client";

import { ArrowRight, CheckCircle2, HeartPulse, LockKeyhole, RadioTower } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

import { useAuth } from "@/contexts/auth-context";

export default function LoginPage() {
  const router = useRouter();
  const { idToken, signIn, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (idToken) router.replace("/dashboard");
  }, [idToken, router]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await signIn(email, password);
      router.replace("/dashboard");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No fue posible iniciar sesión.");
    }
  }

  return (
    <main className="login-page">
      <section className="login-story">
        <div className="login-brand"><HeartPulse /> <span><strong>RedSalud</strong> Andina</span></div>
        <div className="story-copy">
          <span className="eyebrow eyebrow-light">Telemedicina rural</span>
          <h1>Atención especializada, incluso donde la señal termina.</h1>
          <p>Una plataforma clínica segura para conectar centros rurales, especialistas y pacientes.</p>
          <div className="story-points">
            <span><CheckCircle2 /> Información clínica protegida</span>
            <span><RadioTower /> Diseñada para conectividad limitada</span>
          </div>
        </div>
        <div className="terrain" aria-hidden="true"><i /><i /><i /></div>
      </section>

      <section className="login-panel">
        <form className="login-card" onSubmit={submit}>
          <div className="login-icon"><LockKeyhole /></div>
          <span className="eyebrow">Acceso seguro</span>
          <h2>Bienvenido de nuevo</h2>
          <p>Ingresa con las credenciales asignadas por tu organización.</p>

          <label>Correo electrónico<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" placeholder="nombre@centro-salud.co" /></label>
          <label>Contraseña<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" placeholder="••••••••••••" /></label>
          {error && <div className="error-notice">{error}</div>}
          <button className="button button-primary button-wide" disabled={loading}>
            {loading ? "Validando…" : "Ingresar"} <ArrowRight size={18} />
          </button>

          <p className="login-support">Si tienes dificultades para ingresar, comunícate con el administrador de tu centro.</p>
        </form>
      </section>
    </main>
  );
}
