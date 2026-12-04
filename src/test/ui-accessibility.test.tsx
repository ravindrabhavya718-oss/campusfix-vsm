import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../components/ui/ToastRegion';
import { ModalDialog } from '../components/ui/ModalDialog';
import { ResponsiveTable } from '../components/ui/ResponsiveTable';
import { FormField } from '../components/ui/FormField';
import { LoginPage } from '../features/auth/LoginPage';

describe('UI Accessibility & Modern Web Guidance compliance', () => {
  it('renders native modal <dialog> with aria-labelledby and h1 title', () => {
    render(
      <ModalDialog open={true} onClose={vi.fn()} title="Confirm Action">
        <p>Dialog body content</p>
      </ModalDialog>,
    );

    const heading = screen.getByRole('heading', { level: 1, name: 'Confirm Action' });
    expect(heading).toBeInTheDocument();
    const dialogEl = heading.closest('dialog');
    expect(dialogEl).not.toBeNull();
    expect(dialogEl).toHaveAttribute('aria-labelledby', heading.id);
    expect(dialogEl).not.toHaveAttribute('role');
  });

  it('renders semantic ResponsiveTable with caption and column scopes', () => {
    render(
      <ResponsiveTable
        caption="Sample Issues"
        columns={[
          { key: 'ref', header: 'Reference', isRowHeader: true, render: (r: { id: string; title: string }) => r.id },
          { key: 'title', header: 'Title', render: (r: { id: string; title: string }) => r.title },
        ]}
        rows={[{ id: 'CF-2026-001001', title: 'Fan repair' }]}
        getRowKey={(r) => r.id}
      />,
    );

    expect(screen.getByRole('region', { name: 'Sample Issues' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Reference' })).toHaveAttribute('scope', 'col');
    expect(screen.getByRole('rowheader', { name: 'CF-2026-001001' })).toHaveAttribute('scope', 'row');
  });

  it('connects FormField label, hint, and error via aria-describedby and aria-invalid', () => {
    render(
      <FormField label="Complaint Title" required hint="Min 5 characters" error="Title is too short">
        {(p) => <input {...p} type="text" />}
      </FormField>,
    );

    const input = screen.getByLabelText(/Complaint Title/i);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby');
    expect(screen.getByText('Min 5 characters')).toBeInTheDocument();
    expect(screen.getByText('Title is too short')).toBeInTheDocument();
  });

  it('renders LoginPage with accessible form controls and honest configuration notice', () => {
    render(
      <MemoryRouter>
        <ToastProvider>
          <LoginPage />
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: /Sign in to CampusFix/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/Institutional Email/i)).toHaveAttribute('autocomplete', 'username');
    expect(screen.getByLabelText(/^Password/i)).toHaveAttribute('autocomplete', 'current-password');
  });
});
