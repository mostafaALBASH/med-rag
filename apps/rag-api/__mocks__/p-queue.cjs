// CJS mock for p-queue (ESM-only package) used in Jest test environment.
// Executes tasks synchronously for predictable test behavior.
class PQueue {
  async add(fn) {
    return fn();
  }
}

module.exports = { default: PQueue };
module.exports.default = PQueue;
