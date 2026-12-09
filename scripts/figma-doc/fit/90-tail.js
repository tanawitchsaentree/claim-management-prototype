// Part 9: the run fails loudly. Every step that threw was written to `log`; a non-empty log is an error, not a result.
if (log.length) throw new Error('fit-layout: ' + log.length + ' step(s) failed:\n' + log.join('\n'));
return { ok: true, ...screenResult, log };
