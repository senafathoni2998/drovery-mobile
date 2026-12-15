import React from 'react';
import { Alert } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { WorkflowScreen } from '@/features/delivery/screens/WorkflowScreen/WorkflowScreen';
import { workflowApi } from '@/features/delivery/services/workflowApi';

jest.mock('@/features/delivery/services/workflowApi', () => ({
  workflowApi: { completeStep: jest.fn(), generateQR: jest.fn(), validateQR: jest.fn() },
}));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };
const completeStep = workflowApi.completeStep as jest.Mock;
const generateQR = workflowApi.generateQR as jest.Mock;

const CONDITIONS = ['Drone is on the ground', 'Propeller has completely stopped', 'Drone LED is showing yellow'];

async function tickAll() {
  for (const label of CONDITIONS) {
    await fireEvent.press(screen.getByRole('checkbox', { name: label }));
  }
}

const next = (label: string) => screen.getByRole('button', { name: label });

beforeEach(() => {
  jest.clearAllMocks();
  (useRouter as jest.Mock).mockReturnValue(router);
  (useLocalSearchParams as jest.Mock).mockReturnValue({ workflowId: 'load_package' });
  completeStep.mockResolvedValue({});
  generateQR.mockResolvedValue({ payload: 'signed-payload' });
});

describe('WorkflowScreen', () => {
  // What the restyle introduces
  it('shows the workflow title as the header with the step count', async () => {
    await render(<WorkflowScreen />);
    expect(screen.getByRole('header', { name: 'Load package' })).toBeOnTheScreen();
    expect(screen.getByText('Step 1 of 7')).toBeOnTheScreen();
    expect(screen.getByText('Prepare drone')).toBeOnTheScreen();
  });

  it('names the back button and leaves the screen from the first step', async () => {
    await render(<WorkflowScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('exposes the conditions as checkboxes that reflect their state', async () => {
    await render(<WorkflowScreen />);
    const first = screen.getByRole('checkbox', { name: CONDITIONS[0] });
    expect(first).not.toBeChecked();
    await fireEvent.press(first);
    expect(screen.getByRole('checkbox', { name: CONDITIONS[0] })).toBeChecked();
  });

  // Behaviour that must survive
  it('keeps the next button disabled until every condition is ticked', async () => {
    await render(<WorkflowScreen />);
    expect(next('All conditions met')).toBeDisabled();
    await fireEvent.press(screen.getByRole('checkbox', { name: CONDITIONS[0] }));
    await fireEvent.press(screen.getByRole('checkbox', { name: CONDITIONS[1] }));
    expect(next('All conditions met')).toBeDisabled();
    await fireEvent.press(screen.getByRole('checkbox', { name: CONDITIONS[2] }));
    expect(next('All conditions met')).toBeEnabled();
  });

  it('moves to the next step and back again without calling the API when there is no delivery', async () => {
    await render(<WorkflowScreen />);
    await tickAll();
    await fireEvent.press(next('All conditions met'));
    expect(screen.getByText('Step 2 of 7')).toBeOnTheScreen();
    expect(screen.getByText('Show your QR code')).toBeOnTheScreen();
    expect(completeStep).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Previous step' }));
    expect(screen.getByText('Step 1 of 7')).toBeOnTheScreen();
    expect(router.back).not.toHaveBeenCalled();
  });

  it('records the step on the backend before moving on', async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ workflowId: 'load_package', deliveryId: 'D-1' });
    await render(<WorkflowScreen />);
    await tickAll();
    await fireEvent.press(next('All conditions met'));
    expect(completeStep).toHaveBeenCalledWith('D-1', 'load_package', 'prepare_drone');
    await waitFor(() => expect(screen.getByText('Step 2 of 7')).toBeOnTheScreen());
    expect(generateQR).toHaveBeenCalledWith('D-1');
  });

  it('stays on the step and tells the user when the backend refuses it', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    completeStep.mockRejectedValue(new Error('Offline'));
    (useLocalSearchParams as jest.Mock).mockReturnValue({ workflowId: 'load_package', deliveryId: 'D-1' });
    await render(<WorkflowScreen />);
    await tickAll();
    await fireEvent.press(next('All conditions met'));
    expect(alert).toHaveBeenCalledWith("Couldn't save this step", 'Offline');
    expect(screen.getByText('Step 1 of 7')).toBeOnTheScreen();
    alert.mockRestore();
  });

  it('walks the whole flow, gating the scan step, and leaves on the last one', async () => {
    await render(<WorkflowScreen />);
    await tickAll();
    await fireEvent.press(next('All conditions met'));
    await fireEvent.press(next('Box is open'));

    // Step 3: the scan gates the next button.
    expect(screen.getByText('Scan drone QR code')).toBeOnTheScreen();
    expect(next("I've scanned the QR")).toBeDisabled();
    await fireEvent.press(screen.getByRole('button', { name: 'Open scanner' }));
    await act(async () => {
      screen.getByTestId('mock-camera').props.onBarcodeScanned({ data: 'drone' });
    });
    expect(screen.getByText('QR code scanned')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Scan again' })).toBeOnTheScreen();
    expect(next("I've scanned the QR")).toBeEnabled();
    await fireEvent.press(next("I've scanned the QR"));

    await fireEvent.press(next('Package is in the box'));
    expect(screen.getByText('Physical drone button')).toBeOnTheScreen();
    await fireEvent.press(next('Button pressed'));
    expect(screen.getByText('Check drone LED')).toBeOnTheScreen();
    expect(screen.getByText('Package registered, ready to deliver')).toBeOnTheScreen();
    await fireEvent.press(next('LED is green'));

    expect(screen.getByText('Step 7 of 7')).toBeOnTheScreen();
    await fireEvent.press(next('Done'));
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  // States the artboard omits
  it('shows the not-found state for an unknown workflow', async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ workflowId: 'nope' });
    await render(<WorkflowScreen />);
    expect(screen.getByText('Workflow not found.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(router.back).toHaveBeenCalledTimes(1);
  });
});

describe('WorkflowScreen data copy and footer', () => {
  it('announces the scan success politely, not as an alert', async () => {
    await render(<WorkflowScreen />);
    await tickAll();
    await fireEvent.press(next('All conditions met'));
    await fireEvent.press(next('Box is open'));
    await fireEvent.press(screen.getByRole('button', { name: 'Open scanner' }));
    await act(async () => {
      screen.getByTestId('mock-camera').props.onBarcodeScanned({ data: 'drone' });
    });
    expect(screen.getByText('QR code scanned')).toHaveProp('accessibilityLiveRegion', 'polite');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('reads the same wording in both flows', () => {
    const { WORKFLOWS } = jest.requireActual('@/features/delivery/workflow/data');
    const texts = (id: string) =>
      WORKFLOWS[id].steps.map((s: { title: string }) => s.title).join('|');
    expect(texts('load_package')).toContain('Confirm and step back');
    expect(texts('unload_package')).toContain('Confirm and step back');
    expect(WORKFLOWS.load_package.steps[0].instruction).toBe(
      'Before you continue, confirm that the drone meets all of these conditions:',
    );
    expect(WORKFLOWS.unload_package.steps[0].instruction).toBe(
      WORKFLOWS.load_package.steps[0].instruction,
    );
    expect(WORKFLOWS.unload_package.steps[1].hint).toBe(WORKFLOWS.load_package.steps[1].hint);
    expect(WORKFLOWS.unload_package.steps[2].hint).toBe(WORKFLOWS.load_package.steps[2].hint);
    expect(WORKFLOWS.unload_package.steps[6].instruction).toBe(
      WORKFLOWS.load_package.steps[6].instruction,
    );
  });

  it('lights the LED with the bright green', () => {
    const { palette } = jest.requireActual('@/styles/common');
    const { WORKFLOWS } = jest.requireActual('@/features/delivery/workflow/data');
    expect(WORKFLOWS.load_package.steps[5].indicator.color).toBe(palette.greenGlow);
    expect(WORKFLOWS.unload_package.steps[5].indicator.color).toBe(palette.greenGlow);
  });

  it('puts the arrow after the label on the main button, and the check before it on the last step', async () => {
    await render(<WorkflowScreen />);
    // The button's host children are the label and the icon glyph, in drawing order.
    type Json = { props: Record<string, unknown>; children?: (Json | string)[] };
    const find = (n: Json | string | null | undefined, name: string): Json | null => {
      if (!n || typeof n === 'string') return null;
      if (n.props.accessibilityLabel === name && n.props.accessibilityRole === 'button') return n;
      for (const c of n.children ?? []) {
        const hit = find(c, name);
        if (hit) return hit;
      }
      return null;
    };
    const order = (name: string) =>
      find(screen.toJSON() as unknown as Json, name)!.children!.map((c) =>
        typeof c === 'string' || c.props.allowFontScaling === false ? 'icon' : 'label',
      );
    expect(order('All conditions met')).toEqual(['label', 'icon']);

    await tickAll();
    await fireEvent.press(next('All conditions met'));
    await fireEvent.press(next('Box is open'));
    await fireEvent.press(screen.getByRole('button', { name: 'Open scanner' }));
    await act(async () => {
      screen.getByTestId('mock-camera').props.onBarcodeScanned({ data: 'drone' });
    });
    await fireEvent.press(next("I've scanned the QR"));
    await fireEvent.press(next('Package is in the box'));
    await fireEvent.press(next('Button pressed'));
    await fireEvent.press(next('LED is green'));
    expect(order('Done')).toEqual(['icon', 'label']);
  });
});
