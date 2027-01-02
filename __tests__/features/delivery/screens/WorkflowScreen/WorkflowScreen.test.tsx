import React from 'react';
import { Alert } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { WorkflowScreen } from '@/features/delivery/screens/WorkflowScreen/WorkflowScreen';
import { deliveryApi } from '@/features/delivery/services/deliveryApi';
import { workflowApi } from '@/features/delivery/services/workflowApi';

jest.mock('@/features/delivery/services/workflowApi', () => ({
  workflowApi: { completeStep: jest.fn(), generateQR: jest.fn(), validateQR: jest.fn() },
}));

jest.mock('@/features/delivery/services/deliveryApi', () => ({ deliveryApi: { list: jest.fn() } }));

const router = {
  push: jest.fn(),
  back: jest.fn(),
  replace: jest.fn(),
  dismissTo: jest.fn(),
  setParams: jest.fn(),
};
const completeStep = workflowApi.completeStep as jest.Mock;
const generateQR = workflowApi.generateQR as jest.Mock;
const validateQR = workflowApi.validateQR as jest.Mock;
const list = deliveryApi.list as jest.Mock;

/** Scans a QR code that the server has this to say about. */
async function scan(answer: unknown) {
  if (answer instanceof Error) validateQR.mockRejectedValueOnce(answer);
  else validateQR.mockResolvedValueOnce(answer);
  await fireEvent.press(screen.getByRole('button', { name: /Open scanner|Scan again/ }));
  await act(async () => screen.getByTestId('mock-camera').props.onBarcodeScanned({ data: 'drone' }));
}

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
  (useLocalSearchParams as jest.Mock).mockReturnValue({ workflowId: 'load_package', deliveryId: 'D-1' });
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

  it('moves to the next step and back again', async () => {
    await render(<WorkflowScreen />);
    await tickAll();
    await fireEvent.press(next('All conditions met'));
    expect(screen.getByText('Step 2 of 7')).toBeOnTheScreen();
    expect(screen.getByText('Show your QR code')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Previous step' }));
    expect(screen.getByText('Step 1 of 7')).toBeOnTheScreen();
    expect(router.back).not.toHaveBeenCalled();
  });

  it('records the step on the backend before moving on', async () => {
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
    await scan({ valid: true, deliveryId: 'D-1' });
    expect(screen.getByText('The right drone')).toBeOnTheScreen();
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
    // Where the code of the receiver goes.
    expect(router.dismissTo).toHaveBeenCalledWith({ pathname: '/delivery-detail', params: { id: 'D-1' } });
    expect(completeStep).toHaveBeenCalledTimes(7);
  });

  describe('the QR code of the drone', () => {
    const toScan = async () => {
      await render(<WorkflowScreen />);
      await tickAll();
      await fireEvent.press(next('All conditions met'));
      await fireEvent.press(next('Box is open'));
    };

    it.each([
      ['a drone of another delivery', { valid: true, deliveryId: 'D-2' }, 'This drone is for another delivery.'],
      ['any other QR code', { valid: false, reason: 'malformed' }, 'This is not the QR code of a Drovery delivery.'],
      ['one from before', { valid: false, reason: 'expired' }, 'This QR code is too old. Ask for a new one.'],
      ['no answer', new Error('No connection'), 'No connection'],
    ])('is not taken for the right one with %s', async (_what, answer, problem) => {
      await toScan();
      await scan(answer);
      expect(screen.getByRole('alert', { name: problem })).toBeOnTheScreen();
      expect(screen.queryByText('The right drone')).toBeNull();
      expect(next("I've scanned the QR")).toBeDisabled();
      await scan({ valid: true, deliveryId: 'D-1' });
      expect(screen.queryByRole('alert')).toBeNull();
      expect(next("I've scanned the QR")).toBeEnabled();
    });

    it('can be left out, which is not recorded as a scan', async () => {
      await toScan();
      await fireEvent.press(screen.getByRole('button', { name: 'Continue without scanning' }));
      expect(screen.getByText('Step 4 of 7')).toBeOnTheScreen();
      expect(completeStep).not.toHaveBeenCalledWith('D-1', 'load_package', 'scan_drone_qr');
    });

    it('can be put off while the camera is open', async () => {
      await toScan();
      await fireEvent.press(screen.getByRole('button', { name: 'Open scanner' }));
      await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
      expect(screen.queryByTestId('mock-camera')).toBeNull();
      expect(screen.getByRole('button', { name: 'Open scanner' })).toBeOnTheScreen();
    });
  });

  describe('the QR code of the customer', () => {
    const toCode = async () => {
      await render(<WorkflowScreen />);
      await tickAll();
      await fireEvent.press(next('All conditions met'));
    };

    it('says so when it cannot be made, instead of drawing one that means nothing', async () => {
      generateQR.mockRejectedValueOnce(new Error('No connection'));
      await toCode();
      expect(screen.getByText("Couldn't load your QR code")).toBeOnTheScreen();
      await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
      expect(screen.queryByText("Couldn't load your QR code")).toBeNull();
      expect(generateQR).toHaveBeenCalledTimes(2);
    });

    it('is renewed before it runs out', async () => {
      jest.useFakeTimers();
      try {
        await toCode();
        expect(generateQR).toHaveBeenCalledTimes(1);
        // The server takes it for five minutes.
        await act(async () => jest.advanceTimersByTime(4.5 * 60 * 1000));
        expect(generateQR).toHaveBeenCalledTimes(2);
      } finally {
        jest.useRealTimers();
      }
    });
  });

  describe('opened without a delivery', () => {
    const delivery = (id: string, status: string) => ({
      id,
      status,
      trackingId: `TRACK${id}`,
      packages: `Package ${id}`,
      receiver: 'Raka Contoh',
    });
    const open = (workflowId: string, items: unknown[]) => {
      (useLocalSearchParams as jest.Mock).mockReturnValue({ workflowId });
      list.mockResolvedValue({ items, total: items.length });
      return render(<WorkflowScreen />);
    };
    const all = [
      delivery('1', 'AWAITING_HANDOFF'),
      delivery('2', 'AWAITING_HANDOFF'),
      delivery('3', 'PICKUP_IN_PROGRESS'),
      delivery('4', 'IN_TRANSIT'),
    ];

    it('asks which one, out of those that a drone is there for', async () => {
      await open('unload_package', all);
      expect(list).toHaveBeenCalledWith({ status: 'current', sort: 'progress', limit: 20 });
      expect(screen.queryByText('Package 3')).toBeNull();
      expect(screen.queryByText('Package 4')).toBeNull();
      await fireEvent.press(screen.getByRole('button', { name: /Package 2/ }));
      expect(router.setParams).toHaveBeenCalledWith({ deliveryId: '2' });
    });

    it('does not ask when there is only one', async () => {
      await open('load_package', all);
      expect(router.setParams).toHaveBeenCalledWith({ deliveryId: '3' });
      expect(screen.queryByText('Which delivery is it for?')).toBeNull();
    });

    it('says when a package can be loaded, while there is none', async () => {
      await open('load_package', [delivery('4', 'IN_TRANSIT')]);
      expect(screen.getByText('No drone to load yet')).toBeOnTheScreen();
      expect(router.setParams).not.toHaveBeenCalled();
      await fireEvent.press(screen.getByRole('button', { name: 'See my deliveries' }));
      expect(router.replace).toHaveBeenCalledWith('/orders?tab=current');
    });

    it('says so when the deliveries cannot be loaded', async () => {
      (useLocalSearchParams as jest.Mock).mockReturnValue({ workflowId: 'load_package' });
      list.mockRejectedValue(new Error('No connection'));
      await render(<WorkflowScreen />);
      expect(screen.getByText("Couldn't load your deliveries")).toBeOnTheScreen();
      expect(screen.queryByText('No drone to load yet')).toBeNull();
    });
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
    await scan({ valid: true, deliveryId: 'D-1' });
    expect(screen.getByText('The right drone')).toHaveProp('accessibilityLiveRegion', 'polite');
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
    await scan({ valid: true, deliveryId: 'D-1' });
    await fireEvent.press(next("I've scanned the QR"));
    await fireEvent.press(next('Package is in the box'));
    await fireEvent.press(next('Button pressed'));
    await fireEvent.press(next('LED is green'));
    expect(order('Done')).toEqual(['icon', 'label']);
  });
});
