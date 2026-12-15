import React from 'react';
import { processColor, StyleSheet, View } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { DottedLine } from '@/components/ui/DottedLine';
import { palette } from '@/styles/common';

// The line is decoration between two stops of a route, so it is hidden from screen
// readers and the queries have to ask for hidden elements.
const hidden = { includeHiddenElements: true };

type Host = { type: string; props: Record<string, any>; children?: (Host | string)[] };

/** The test renderer only knows host elements, so look for a drawn part by its native name. */
function drawn(el: Host, type: string): Host {
  const stack: Host[] = [el];
  while (stack.length > 0) {
    const node = stack.pop() as Host;
    if (node.type === type) return node;
    for (const child of node.children ?? []) if (typeof child !== 'string') stack.push(child);
  }
  throw new Error(`no ${type} was drawn`);
}

const part = (type: string) => drawn(screen.getByTestId('line', hidden) as unknown as Host, type);
const line = () => part('RNSVGLine');

describe('DottedLine', () => {
  it('fills the height its column leaves and is 2 dp wide', async () => {
    await render(<DottedLine testID="line" />);
    expect(screen.getByTestId('line', hidden)).toHaveStyle({ flexGrow: 1, width: 2 });
  });

  it('draws round 2 dp dots with 2 dp of air between them, in the connector colour', async () => {
    await render(<DottedLine testID="line" />);
    expect(line().props).toMatchObject({
      stroke: { type: 0, payload: processColor(palette.connector) },
      strokeWidth: 2,
      // 1 = round caps: a short dash with round caps is what makes a dot.
      strokeLinecap: 1,
      // dash 0.5 + a 2 dp cap = one dot; 4 = the 2 dp of air plus the cap that eats into it.
      strokeDasharray: [0.5, 4],
    });
  });

  it('runs down the middle of its width, from the first dot to the bottom edge', async () => {
    await render(<DottedLine testID="line" />);
    expect(line().props).toMatchObject({ x1: 1, y1: 1, x2: 1, y2: '100%' });
  });

  // Without its own size a drawing falls back to 150 px on the web and runs through whatever is below it.
  it('never draws past the bottom of its own box', async () => {
    await render(<DottedLine testID="line" thickness={4} />);
    expect(screen.getByTestId('line', hidden)).toHaveStyle({ overflow: 'hidden' });
    const canvas = StyleSheet.flatten(part('RNSVGSvgView').props.style);
    expect(canvas).toMatchObject({ width: 4, height: '100%' });
  });

  it('thickness and gap change the dots, and the width follows the thickness', async () => {
    await render(<DottedLine testID="line" thickness={4} gap={6} />);
    expect(screen.getByTestId('line', hidden)).toHaveStyle({ width: 4 });
    expect(line().props).toMatchObject({ strokeWidth: 4, strokeDasharray: [1, 10], x1: 2, y1: 2, x2: 2 });
  });

  it('takes another colour', async () => {
    await render(<DottedLine testID="line" color={palette.green} />);
    expect(line().props.stroke).toEqual({ type: 0, payload: processColor(palette.green) });
  });

  it('lets the caller space it or give it a fixed height, but never change its width', async () => {
    await render(<DottedLine testID="line" style={{ marginVertical: 4, flexGrow: 0, height: 30, width: 20 }} />);
    expect(screen.getByTestId('line', hidden)).toHaveStyle({ marginVertical: 4, flexGrow: 0, height: 30, width: 2 });
  });

  it('is skipped by screen readers', async () => {
    await render(
      <View>
        <DottedLine testID="line" />
      </View>,
    );
    expect(screen.queryByTestId('line')).toBeNull();
    expect(screen.getByTestId('line', hidden)).toBeOnTheScreen();
  });
});
