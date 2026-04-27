window.integrationService = (() => {
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function shouldSucceed(forceSuccess) {
    if (forceSuccess === 'success') {
      return true;
    }

    if (forceSuccess === 'failure') {
      return false;
    }

    return Math.random() >= 0.35;
  }

  async function runSimulation(actionLabel, payload, options = {}) {
    const latencyMs = options.latencyMs ?? 1200;
    const forceSuccess = options.forceSuccess ?? localStorage.getItem('nrmIntegrationMode') ?? 'random';

    await wait(latencyMs);

    if (shouldSucceed(forceSuccess)) {
      return {
        ok: true,
        actionLabel,
        payload,
        timestamp: new Date().toISOString()
      };
    }

    return {
      ok: false,
      actionLabel,
      payload,
      timestamp: new Date().toISOString(),
      errorMessage: `${actionLabel} failed in the simulated integration service.`
    };
  }

  return {
    submitRecord(record, options) {
      return runSimulation('Submit record', record, options);
    },

    generateOutput(record, options) {
      return runSimulation('Generate output', record, options);
    },

    sendDistribution(distributionRequest, options) {
      return runSimulation('Send distribution', distributionRequest, options);
    }
  };
})();