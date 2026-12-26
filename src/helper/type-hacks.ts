export type RequireAllKeys<K extends PropertyKey, T extends Record<K, unknown>> = T;

export type Range<N extends number, Acc extends number[] = []> = Acc["length"] extends N ? Acc[number] : Range<N, [...Acc, Acc["length"]]>;