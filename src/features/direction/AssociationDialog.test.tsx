import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { AssociationDialog } from './AssociationDialog';

it('prevents dirty-draft dismissal and duplicate association intent while a save is pending', async () => {
  let finishSave: () => void = () => {
    throw new Error('Save not started');
  };
  const pending = new Promise<void>((resolve) => {
    finishSave = () => resolve();
  });
  const onSubmit = vi.fn().mockReturnValue(pending);
  const onClose = vi.fn();
  const id = '11111111-1111-4111-8111-111111111111';
  render(
    <AssociationDialog
      kind="task"
      options={[{ id, label: 'Synthetic existing task' }]}
      onSubmit={onSubmit}
      onClose={onClose}
    />,
  );
  await userEvent.selectOptions(screen.getByRole('combobox'), id);
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.getByText('Discard unsaved changes?')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Associate task' }));
  expect(
    screen.getByRole('button', { name: 'Discard changes' }),
  ).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Keep editing' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Close dialog' })).toBeDisabled();
  expect(screen.getByRole('combobox')).toBeDisabled();
  await userEvent.click(
    screen.getByRole('button', { name: 'Discard changes' }),
  );
  await userEvent.click(screen.getByRole('button', { name: 'Associating…' }));
  expect(onClose).not.toHaveBeenCalled();
  expect(onSubmit).toHaveBeenCalledExactlyOnceWith(id);
  await act(async () => {
    finishSave();
    await pending;
  });
  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
});
