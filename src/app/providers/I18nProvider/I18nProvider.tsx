/**
 * I18nProvider — bootstrap de i18next.
 * Inicializa la instancia de i18next antes de renderizar hijos.
 */
import { type ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import i18n from '@shared/i18n';

interface I18nProviderProps {
  children: ReactNode;
}

export const I18nProvider = ({ children }: I18nProviderProps) => {
  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
};
