/* eslint-disable react-refresh/only-export-components */
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, type ReactElement } from 'react';
import {
  MemoryRouter,
  useLocation,
  type InitialEntry,
  type Location,
} from 'react-router-dom';
import { I18nProvider } from '@/components/i18n/I18nProvider';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import './loadTexts';

function LocationProbe({ onChange }: { onChange: (location: Location) => void }) {
  const location = useLocation();
  useEffect(() => onChange(location), [location, onChange]);
  return null;
}

/**
 * Renders UI inside the providers the app uses.
 * `location()` returns the current router location, for navigation assertions.
 */
export function renderApp(ui: ReactElement, entry: InitialEntry = '/') {
  const visited: Location[] = [];
  const onChange = (location: Location) => void visited.push(location);
  const user = userEvent.setup();
  const view = render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[entry]}>
        <I18nProvider>
          {ui}
          <LocationProbe onChange={onChange} />
        </I18nProvider>
      </MemoryRouter>
    </ThemeProvider>
  );
  return { user, location: () => visited.at(-1)!, ...view };
}
