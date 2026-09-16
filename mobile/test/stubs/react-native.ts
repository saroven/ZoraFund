export const Platform: { OS: string; select: (options: Record<string, unknown>) => unknown } = {
  OS: 'android',
  select: (options) => options.android ?? options.native ?? options.default,
};

export default { Platform };
