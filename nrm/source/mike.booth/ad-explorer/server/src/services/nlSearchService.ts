import { AzureOpenAI } from 'openai';
import { config } from '../config.js';

const SYSTEM_PROMPT = `You are an LDAP filter generator for Active Directory. Convert natural language queries into valid LDAP search filters.

Available AD attributes:
- sAMAccountName: username (e.g. jsmith)
- displayName: full display name
- givenName: first name
- sn: surname / last name
- mail: email address (e.g. user@company.com)
- department: department name
- title: job title
- company: company name
- manager: manager's distinguished name
- telephoneNumber: office phone
- mobile: mobile phone
- streetAddress, l (city), st (state), postalCode: address fields
- employeeID: employee ID
- userAccountControl: account flags (bit flags — 0x0002 means disabled)
- memberOf: group memberships (distinguished names)
- description: account description
- whenCreated: creation date
- objectClass: always include (objectClass=user)(objectCategory=person) for user searches

Rules:
1. Always wrap user searches with (&(objectClass=user)(objectCategory=person)...)
2. For group searches, use (&(objectClass=group)...)
3. Use wildcard (*) for partial matches: (mail=*@erpsuites.com)
4. For "disabled" accounts: (userAccountControl:1.2.840.113556.1.AD.4:=2)
5. For "enabled" accounts: (!(userAccountControl:1.2.840.113556.1.AD.4:=2))
6. For group membership checks: (memberOf=CN=GroupName,...)
7. Combine conditions with & (AND) or | (OR)

Respond with ONLY a JSON object in this exact format, no markdown:
{"filter": "<ldap_filter>", "type": "users" | "groups", "description": "<brief human-readable description of what the filter does>"}`;

let client: AzureOpenAI | null = null;

function getClient(): AzureOpenAI {
  if (!client) {
    const { endpoint, apiKey } = config.azureOpenAI;
    if (!endpoint || !apiKey) {
      throw new Error('Azure OpenAI is not configured. Set AZURE_OPENAI_ENDPOINT and AZURE_OPENAI_API_KEY in .env');
    }
    client = new AzureOpenAI({
      endpoint,
      apiKey,
      apiVersion: '2024-08-01-preview',
    });
  }
  return client;
}

export interface NLSearchResult {
  filter: string;
  type: 'users' | 'groups';
  description: string;
}

export async function translateToLdapFilter(query: string): Promise<NLSearchResult> {
  const openai = getClient();

  const response = await openai.chat.completions.create({
    model: config.azureOpenAI.deployment,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: query },
    ],
    temperature: 0,
    max_tokens: 500,
  });

  const content = response.choices[0]?.message?.content?.trim();
  if (!content) {
    throw new Error('No response from AI model');
  }

  const parsed = JSON.parse(content) as NLSearchResult;

  if (!parsed.filter || !parsed.type || !parsed.description) {
    throw new Error('Invalid response format from AI model');
  }

  // Basic validation: filter must start with ( and end with )
  if (!parsed.filter.startsWith('(') || !parsed.filter.endsWith(')')) {
    throw new Error('Generated filter is not valid LDAP syntax');
  }

  return parsed;
}
