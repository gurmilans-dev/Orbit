import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Button } from './Button';
import { Dialog } from './Dialog';

function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open details</Button>
      {open && (
        <Dialog title="Synthetic details" onClose={() => setOpen(false)}>
          <Button data-autofocus onClick={() => setOpen(false)}>
            Close details
          </Button>
        </Dialog>
      )}
    </>
  );
}

it('restores the opener after a pointer activation that supplies no automatic browser focus', () => {
  render(<Example />);
  const opener = screen.getByRole('button', { name: 'Open details' });
  // fireEvent intentionally avoids userEvent’s implicit pointer-focus behavior.
  fireEvent.click(opener);
  expect(screen.getByRole('button', { name: 'Close details' })).toHaveFocus();
  fireEvent.click(screen.getByRole('button', { name: 'Close details' }));
  expect(opener).toHaveFocus();
});
