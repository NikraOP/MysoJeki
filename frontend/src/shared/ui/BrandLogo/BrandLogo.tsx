import logoBase from '@/shared/assets/logo-base.webp'
import logoCleaverMark from '@/shared/assets/logo-cleaver-mark.webp'
import logoCleaver from '@/shared/assets/logo-cleaver.webp'
import './BrandLogo.scss'

interface BrandLogoProps {
  variant?: 'dock' | 'mobile'
}

export function BrandLogo({ variant = 'dock' }: BrandLogoProps) {
  if (variant === 'mobile') {
    return (
      <span className="brand-logo brand-logo--mobile">
        <span className="brand-logo__stage">
          <img
            src={logoBase}
            alt="МясоЖеки"
            className="brand-logo__layer"
            draggable={false}
          />
          <img
            src={logoCleaver}
            alt=""
            aria-hidden="true"
            className="brand-logo__layer"
            draggable={false}
          />
        </span>
      </span>
    )
  }

  return (
    <span className="brand-logo brand-logo--dock">
      <span className="brand-logo__mark" aria-hidden="true">
        <img
          src={logoCleaverMark}
          alt=""
          className="brand-logo__mark-img"
          draggable={false}
        />
        <span className="brand-logo__dot" />
      </span>

      <span className="brand-logo__full">
        <span className="brand-logo__stage">
          <img
            src={logoBase}
            alt="МясоЖеки"
            className="brand-logo__layer"
            draggable={false}
          />
          <img
            src={logoCleaver}
            alt=""
            aria-hidden="true"
            className="brand-logo__layer"
            draggable={false}
          />
        </span>
      </span>
    </span>
  )
}
