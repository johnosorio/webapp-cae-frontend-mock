import { useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { getDevLoginUrl, getLoginUrl } from '@shared/services/auth';

const devProfiles = [
  {
    id: 'prl',
    title: 'Entrar como Equipo PRL',
    description: 'Validación documental, riesgo CAE, bloqueo y acciones operativas.',
    roles: ['cae-equipo-prl'],
  },
  {
    id: 'admin',
    title: 'Entrar como Admin',
    description: 'Administración CAE con permisos PRL ampliados para pruebas DEV.',
    roles: ['cae-admin', 'cae-equipo-prl'],
  },
];

export function LoginRedirect() {
  const isDev = import.meta.env.VITE_APP_ENV === 'dev';

  useEffect(() => {
    if (!isDev) {
      window.location.href = getLoginUrl();
    }
  }, [isDev]);

  if (isDev) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background px-6">
        <Card className="w-full max-w-3xl shadow-md">
          <CardContent className="p-8 space-y-6">
            <Badge className="bg-warning/15 text-warning-foreground mb-2">DEV</Badge>
            <h1 className="text-2xl font-semibold mb-2">Login simulado Portal CAE</h1>
            <p className="text-sm text-muted-foreground">
              Selecciona un perfil fijo de desarrollo. El frontend sigue sin gestionar tokens:
              el BFF guarda la sesión simulada en cookie HttpOnly.
            </p>

            <div className="flex flex-col gap-4">
              {devProfiles.map((profile) => (
                <Card key={profile.id} className="border-border">
                  <CardContent className="p-4">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                      <div className="flex flex-col gap-1">
                        <h3 className="text-base font-semibold">{profile.title}</h3>
                        <p className="text-sm text-muted-foreground mb-2">{profile.description}</p>
                        <div className="flex flex-wrap gap-1">
                          {profile.roles.map((role) => (
                            <Badge key={role} variant="outline">{role}</Badge>
                          ))}
                        </div>
                      </div>
                      <Button
                        onClick={() => {
                          window.location.href = getDevLoginUrl(profile.id);
                        }}
                      >
                        Entrar
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center h-screen gap-4">
      <div className="size-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      <p className="text-sm text-muted-foreground">Redirigiendo al inicio de sesión...</p>
    </div>
  );
}
