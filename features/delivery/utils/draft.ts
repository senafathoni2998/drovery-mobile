import { PACKAGE_TYPES } from '@/features/delivery/packageTypes';

/** An order that is not placed yet. It travels between the screens in the route params. */
export interface Draft {
  from: string;
  to: string;
  receiver: string;
  /** Can be empty. */
  receiverPhone: string;
  packages: string;
  packageSize: string;
  packageWeight: string;
  packageTypes: string[];
  /** Wire formats (see pickupDateTime), in Jakarta time. Both empty: as soon as possible. */
  pickupDate: string;
  pickupTime: string;
}

/** As the params of `/create-delivery` and `/delivery-confirmation`. */
export const draftParams = (draft: Draft) => ({
  ...draft,
  packageTypes: JSON.stringify(draft.packageTypes),
});

/** Reads a draft from route params. They can come from a link, so anything can be in there. */
export function readDraft(params: Record<string, string | string[] | undefined>): Draft {
  const text = (name: keyof Draft) => {
    const value = params[name];
    return typeof value === 'string' ? value : '';
  };
  return {
    from: text('from'),
    to: text('to'),
    receiver: text('receiver'),
    receiverPhone: text('receiverPhone'),
    packages: text('packages'),
    packageSize: text('packageSize'),
    packageWeight: text('packageWeight'),
    packageTypes: readTypes(text('packageTypes')),
    pickupDate: text('pickupDate'),
    pickupTime: text('pickupTime'),
  };
}

function readTypes(json: string): string[] {
  try {
    const value: unknown = JSON.parse(json);
    return Array.isArray(value) ? PACKAGE_TYPES.map((t) => t.id).filter((id) => value.includes(id)) : [];
  } catch {
    return [];
  }
}

/** Whether nothing is missing. Whether it makes sense is for the form, and then the server. */
export const isComplete = (draft: Draft) =>
  !!(
    draft.from &&
    draft.to &&
    draft.receiver &&
    draft.packages &&
    draft.packageSize &&
    draft.packageWeight &&
    draft.packageTypes.length
  );

/** The same order again, as soon as possible. From a delivery, or from a favorite. */
export const draftOf = (source: {
  fromAddress: string;
  toAddress: string;
  receiver: string;
  receiverPhone?: string | null;
  packages: string;
  packageSize: string;
  packageWeight: number;
  packageTypes: string[];
}): Draft => ({
  from: source.fromAddress,
  to: source.toAddress,
  receiver: source.receiver,
  receiverPhone: source.receiverPhone ?? '',
  packages: source.packages,
  packageSize: source.packageSize,
  packageWeight: String(source.packageWeight),
  packageTypes: source.packageTypes,
  pickupDate: '',
  pickupTime: '',
});
