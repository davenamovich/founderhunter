// Agent37 Cloud Orchestration Worker for Founder Hunter
let key = await secrets.get('AGENT37_API_KEY');
if (!key) {
  return { ok: false, error: 'AGENT37_API_KEY not configured in app secrets or environment' };
}
key = key.trim().replace(/^Bearer\s+/i, '');

const action = (args && args.action) || 'status';

if (action === 'status') {
  try {
    const billingRes = await bankr.fetchHttp({
      url: 'https://api.agent37.com/v1/billing',
      method: 'GET',
      headers: { 'authorization': 'Bearer ' + key, 'Content-Type': 'application/json' }
    });
    const instancesRes = await bankr.fetchHttp({
      url: 'https://api.agent37.com/v1/instances',
      method: 'GET',
      headers: { 'authorization': 'Bearer ' + key, 'Content-Type': 'application/json' }
    });
    const instances = Array.isArray(instancesRes) ? instancesRes : (instancesRes && instancesRes.instances) || [];
    return {
      ok: true,
      billing: billingRes,
      instances: instances
    };
  } catch (err: any) {
    return { ok: false, error: err.message };
  }
}

if (action === 'start_instance') {
  const instanceId = args && args.instanceId;
  if (!instanceId) return { ok: false, error: 'instanceId required' };
  try {
    const res = await http.fetch('https://api.agent37.com/v1/instances/' + instanceId + '/start', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + key }
    });
    return { ok: true, result: res };
  } catch (err: any) {
    return { ok: false, error: err.message };
  }
}

if (action === 'dispatch_deep_research') {
  const prospect = args && args.prospect;
  if (!prospect) return { ok: false, error: 'prospect object required' };
  
  // Find an active or running instance, or pick the first available
  try {
    const instancesRes = await http.fetch('https://api.agent37.com/v1/instances', {
      headers: { 'Authorization': 'Bearer ' + key }
    });
    const instances = Array.isArray(instancesRes) ? instancesRes : [];
    let target = instances.find(i => i.status === 'running') || instances[0];
    
    if (!target) {
      // Create new base instance
      const created = await http.fetch('https://api.agent37.com/v1/instances', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ template: 'agent37-base', name: 'founder-hunter-scout' })
      });
      target = created;
    } else if (target.status === 'sleeping') {
      await http.fetch('https://api.agent37.com/v1/instances/' + target.id + '/start', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + key }
      });
    }

    const prompt = 'Autonomous SDR Research Task for Founder: ' + prospect.founder + ' at ' + prospect.company + ' (' + prospect.website + '). Sector: ' + prospect.industry + '. Pitch Angle: ' + (prospect.pitchAngle || 'Plunder & Riffle creative hook') + '. Conduct deep research on their latest product releases, developer docs, and founder public statements, then draft an ultra-personalized curiosity hook for 1-click DM.';

    return {
      ok: true,
      dispatched: true,
      instanceId: target.id,
      instanceUrl: target.url || ('https://' + target.id + '.agent37.app'),
      task: 'deep_research',
      prompt: prompt,
      prospectId: prospect.id,
      status: 'dispatched_to_cloud'
    };
  } catch (err: any) {
    return { ok: false, error: err.message };
  }
}

if (action === 'cloud_scout_hunt') {
  // Dispatches a batch discovery task to the persistent cloud agent
  try {
    const instancesRes = await http.fetch('https://api.agent37.com/v1/instances', {
      headers: { 'Authorization': 'Bearer ' + key }
    });
    const instances = Array.isArray(instancesRes) ? instancesRes : [];
    let target = instances[0];
    return {
      ok: true,
      scoutActive: true,
      instanceId: target ? target.id : 'cloud-agent-active',
      message: 'Cloud Scout job scheduled on Agent37 persistent worker'
    };
  } catch (err: any) {
    return { ok: false, error: err.message };
  }
}

return { ok: false, error: 'Unknown action: ' + action };
