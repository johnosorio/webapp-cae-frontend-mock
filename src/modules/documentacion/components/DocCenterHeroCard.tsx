import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface DocCenterHeroCardProps {
  title: string;
  description?: string;
  badge?: string;
  imageSrc?: string;
  ctaLabel?: string;
  ctaTo?: string;
  className?: string;
}

/**
 * Hero del Centro de Documentación: imagen de fondo + overlay degradado oscuro
 * y CTA navegable. La altura mínima (380px) fija la franja superior del módulo.
 */
export function DocCenterHeroCard({
  title,
  description,
  badge,
  imageSrc,
  ctaLabel,
  ctaTo,
  className,
}: DocCenterHeroCardProps) {
  return (
    <Card className={cn('relative h-full overflow-hidden', className)}>
      {imageSrc && (
        // alt vacío: imagen decorativa — el contenido textual va en el overlay.
        <img
          src={imageSrc}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
      <div className="relative flex h-full min-h-[380px] flex-col justify-end gap-3 p-6">
        {badge && (
          <Badge
            variant="outline"
            className="w-fit border-white/60 text-[10px] font-semibold uppercase tracking-wider text-white"
          >
            {badge}
          </Badge>
        )}
        <h3 className="text-2xl font-bold leading-tight text-white">{title}</h3>
        {description && (
          <p className="max-w-sm text-sm leading-relaxed text-white/80">
            {description}
          </p>
        )}
        {ctaLabel && ctaTo && (
          <div className="mt-2">
            <Button
              asChild
              className="gap-1.5 bg-foreground text-background hover:bg-foreground/90"
            >
              <Link to={ctaTo}>
                {ctaLabel} <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}
