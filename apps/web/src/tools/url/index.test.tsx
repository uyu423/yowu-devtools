import { screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { urlTool } from '.';

it('renders the tool inside the app providers', () => {
  renderApp(<urlTool.Component />, '/url/');
  expect(screen.getByText('URL Encode/Decode')).toBeTruthy();
});
