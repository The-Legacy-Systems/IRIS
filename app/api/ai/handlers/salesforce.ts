// src/app/api/ai/handlers/salesforce.ts

import { AgentInput, AgentOutput } from '../agent/types';
import { supabaseAdmin } from '@/app/api/utils/supabaseAdmin';
import { SalesforceLeadRecord } from '../../../types-interfaces/salesforceInterfaces';

export async function handleSalesforceTask(input: AgentInput): Promise<AgentOutput> {
    try {
        const { userId, prompt } = input;


        let { data: salesforceData, error } = await supabaseAdmin
            .from('salesforce_users')
            .select('access_token, instance_url, refresh_token, email, expires_at')
            .eq('email', userId)
            .single();

        if (error || !salesforceData) {
            const { data: allUsers } = await supabaseAdmin
                .from('salesforce_users')
                .select('access_token, instance_url, refresh_token, email, salesforce_id, expires_at')
                .limit(10);
            
            
            if (userId && userId.length > 10) {
                const { data: byIdData, error: byIdError } = await supabaseAdmin
                    .from('salesforce_users')
                    .select('access_token, instance_url, refresh_token, email, expires_at')
                    .eq('salesforce_id', userId)
                    .single();
                
                if (!byIdError && byIdData) {
                    salesforceData = byIdData;
                    error = null;
                }
            }
            
            if (error || !salesforceData) {
                return {
                    reply: 'Salesforce connection not found. Please reconnect Salesforce in /dashboard/leads.',
                    handledBy: 'salesforce',
                    success: false,
                };
            }
        }

        if (error || !salesforceData) {
            return {
                reply: 'Salesforce connection not found. Please reconnect Salesforce in /dashboard/leads.',
                handledBy: 'salesforce',
                success: false,
            };
        }

        const { access_token, refresh_token, instance_url, expires_at } = salesforceData;

        const isTokenExpired = expires_at && new Date(expires_at) <= new Date();
        

        let freshToken = access_token;

        if (isTokenExpired) {
            freshToken = await getFreshAccessToken(refresh_token);
            
            if (!freshToken) {
                freshToken = access_token;
            }
        } 
        
        const testResponse = await fetch(`${instance_url}/services/oauth2/userinfo`, {
            headers: {
                'Authorization': `Bearer ${freshToken}`,
                'Accept': 'application/json'
            },
        });
        
        if (!testResponse.ok) {
            const refreshedToken = await getFreshAccessToken(refresh_token);
            
            if (refreshedToken) {
                freshToken = refreshedToken;
                
                const retryResponse = await fetch(`${instance_url}/services/oauth2/userinfo`, {
                    headers: {
                        'Authorization': `Bearer ${freshToken}`,
                        'Accept': 'application/json'
                    },
                });
                
                if (!retryResponse.ok) {
                    return {
                        reply: ' Salesforce session expired. Please reconnect Salesforce by clicking the "Connect Salesforce" button in /dashboard/leads.',
                        handledBy: 'salesforce',
                        success: false,
                    };
                }
            } else {
                return {
                    reply: ' Salesforce session expired. Please reconnect Salesforce by clicking the "Connect Salesforce" button in /dashboard/leads.',
                    handledBy: 'salesforce',
                    success: false,
                };
            }
        }

        const lowerPrompt = prompt.toLowerCase();
        
        if (lowerPrompt.includes('account')) {
            if (lowerPrompt.includes('delete') || lowerPrompt.includes('remove') || lowerPrompt.includes('trash')) {
                return await handleAccountDeletion(freshToken, instance_url, prompt);
            } else if (lowerPrompt.includes('create') || lowerPrompt.includes('add') || lowerPrompt.includes('new')) {
                return await handleAccountCreation(freshToken, instance_url, prompt);
            } else if (lowerPrompt.includes('update') || lowerPrompt.includes('edit') || lowerPrompt.includes('modify')) {
                return await handleAccountUpdate(freshToken, instance_url, prompt);
            } else if (lowerPrompt.includes('show') || lowerPrompt.includes('list') || lowerPrompt.includes('get')) {
                return await handleSalesforceRead(freshToken, instance_url, prompt);
            }
        }
        
        if (lowerPrompt.includes('opportunity') || lowerPrompt.includes('opportunities')) {
            if (lowerPrompt.includes('delete') || lowerPrompt.includes('remove') || lowerPrompt.includes('trash')) {
                return await handleOpportunityDeletion(freshToken, instance_url, prompt);
            } else if (lowerPrompt.includes('create') || lowerPrompt.includes('add') || lowerPrompt.includes('new')) {
                return await handleOpportunityCreation(freshToken, instance_url, prompt);
            } else if (lowerPrompt.includes('update') || lowerPrompt.includes('edit') || lowerPrompt.includes('modify')) {
                return await handleOpportunityUpdate(freshToken, instance_url, prompt);
            } else if (lowerPrompt.includes('show') || lowerPrompt.includes('list') || lowerPrompt.includes('get')) {
                return await handleSalesforceRead(freshToken, instance_url, prompt);
            }
        }
        
        
        if (lowerPrompt.includes('email') && (lowerPrompt.includes('add') || lowerPrompt.includes('update'))) {
            return await handleLeadEmailUpdate(freshToken, instance_url, prompt);
        } else if (lowerPrompt.includes('lead') && lowerPrompt.includes('delete')) {
            return await handleLeadDeletion(freshToken, instance_url, prompt);
        } else if (lowerPrompt.includes('lead') && lowerPrompt.includes('create')) {
            return await handleLeadCreation(freshToken, instance_url, prompt);
        } else if (lowerPrompt.includes('lead') || lowerPrompt.includes('show') || lowerPrompt.includes('list') || lowerPrompt.includes('get')) {
            return await handleSalesforceRead(freshToken, instance_url, prompt);
        }
        
        if (lowerPrompt.includes('task') && lowerPrompt.includes('create')) {
            return await handleTaskCreation(freshToken, instance_url, prompt);
        }
        
        return await testSalesforceConnection(freshToken, instance_url);

    } catch (err: unknown) {
        console.log("[handleSalesforceTask] Error:", err);

        return {
            reply: `Salesforce Error: ${err instanceof Error ? err.message : 'Unexpected error'}`,
            handledBy: 'salesforce',
            success: false,
        };
    }
}

async function getFreshAccessToken(refresh_token: string): Promise<string | null> {
    try {
        const params = new URLSearchParams({
            grant_type: 'refresh_token',
            client_id: process.env.SALESFORCE_CLIENT_ID!,
            client_secret: process.env.SALESFORCE_CLIENT_SECRET!,
            refresh_token: refresh_token
        });

        const response = await fetch('https://login.salesforce.com/services/oauth2/token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: params.toString()
        });

        if (!response.ok) {
            const errorText = await response.text();
            
            if (response.status === 400 && errorText.includes('invalid_grant')) {
                return null;
            }
            return null;
        }

        const data = await response.json();
        
        if (data.access_token) {
            await updateStoredTokens(refresh_token, data.access_token, data.expires_in);
        }
        
        return data.access_token;
    } catch (error) {
        console.log('Token refresh error:', error);
        return null;
    }
}

async function updateStoredTokens(oldRefreshToken: string, newAccessToken: string, expiresIn?: number) {
    try {
        const updateData: any = { access_token: newAccessToken };
        
        if (expiresIn && typeof expiresIn === 'number' && expiresIn > 0) {
            updateData.expires_in = expiresIn;
            updateData.expires_at = new Date(Date.now() + (expiresIn * 1000)).toISOString();
        }
        
        await supabaseAdmin
            .from('salesforce_users')
            .update(updateData)
            .eq('refresh_token', oldRefreshToken);
    } catch (error) {
    }
}

async function testSalesforceConnection(access_token: string, instance_url: string): Promise<AgentOutput> {
    try {
        const identityResponse = await fetch(`${instance_url}/services/oauth2/userinfo`, {
            headers: {
                'Authorization': `Bearer ${access_token}`,
                'Accept': 'application/json'
            },
        });

        if (!identityResponse.ok) {
            const errorText = await identityResponse.text();
            if (identityResponse.status === 401) {
                return {
                    reply: 'Salesforce session expired. Please reconnect Salesforce in /dashboard/leads.',
                    handledBy: 'salesforce',
                    success: false,
                };
            }
            throw new Error(`API error ${identityResponse.status}: ${errorText}`);
        }

        const userInfo = await identityResponse.json();
        return {
            reply: `Salesforce connected successfully! User: ${userInfo.name}. Ready to help with your CRM tasks.`,
            handledBy: 'salesforce',
            success: true,
        };
    } catch (error) {
        return {
            reply: `Salesforce connection test failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
            handledBy: 'salesforce',
            success: false,
        };
    }
}

async function handleLeadEmailUpdate(access_token: string, instance_url: string, prompt: string): Promise<AgentOutput> {
    try {
        const queryResponse = await fetch(`${instance_url}/services/data/v60.0/query?q=SELECT+Id,Name,Email+FROM+Lead+LIMIT+10`, {
                headers: {
                    'Authorization': `Bearer ${access_token}`,
                    'Accept': 'application/json'
                },
        });

        if (!queryResponse.ok) {
            const errorText = await queryResponse.text();
            
            
            return {
                reply: `Unable to fetch leads. Error: ${queryResponse.status} - ${errorText}`,
                handledBy: 'salesforce',
                success: false,
            };
        }

        const queryData = await queryResponse.json();
        const leads: SalesforceLeadRecord[] = queryData.records || [];

        if (leads.length === 0) {
            return {
  reply: "No leads found",
  handledBy: "salesforce",
  success: true,
} as const;



        }

        const lowerPrompt = prompt.toLowerCase();
        let leadToUpdate = null;
        
        for (const lead of leads) {
            if (lead.Name && lowerPrompt.includes(lead.Name.toLowerCase())) {
                leadToUpdate = lead;
                break;
            }
        }
        
        if (!leadToUpdate && leads.length > 1) {
            const leadList = leads.map((lead, index) => 
                `${index + 1}. ${lead.Name || 'No Name'} (${lead.Email || 'No email'})`
            ).join('\n');
            
            return {
                reply: `I found ${leads.length} leads. Please specify which one to update:\n\n${leadList}\n\nOr provide the lead name or email address.`,
                handledBy: 'salesforce',
                success: false,
            };
        }
        
        if (!leadToUpdate) {
            leadToUpdate = leads[0];
        }
        
        const emailMatch = prompt.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
        if (!emailMatch) {
            return {
                reply: `Please provide an email address to add to lead "${leadToUpdate.Name}". For example: "add email john@company.com to lead"`,
                handledBy: 'salesforce',
                success: false,
            };
        }
        
        const emailToAdd = emailMatch[1];
        
        const updateResponse = await fetch(`${instance_url}/services/data/v60.0/sobjects/Lead/${leadToUpdate.Id}`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${access_token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                Email: emailToAdd
            })
        });

        if (updateResponse.ok) {
            return {
                reply: `Successfully updated email for lead "${leadToUpdate.Name}" to ${emailToAdd}.`,
                handledBy: 'salesforce',
                success: true,
            };
        } else {
            const errorText = await updateResponse.text();
            return {
                reply: `Failed to update lead email. Error: ${updateResponse.status} - ${errorText}`,
                handledBy: 'salesforce',
                success: false,
            };
        }
    } catch (error) {
        return {
            reply: `Error updating lead email: ${error instanceof Error ? error.message : 'Unknown error'}`,
            handledBy: 'salesforce',
            success: false,
        };
    }
}

async function handleTaskCreation(access_token: string, instance_url: string, prompt: string): Promise<AgentOutput> {
    try {
        const subject = prompt.replace(/create.*task/i, '').trim() || 'New Task';
        
        const taskData = {
            Subject: subject,
            Status: 'Not Started',
            Priority: 'Normal'
        };

        const createResponse = await fetch(`${instance_url}/services/data/v60.0/sobjects/Task`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${access_token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(taskData)
        });

        if (createResponse.ok) {
            const result = await createResponse.json();
            return {
                reply: `Successfully created task: "${subject}" (ID: ${result.id}).`,
                handledBy: 'salesforce',
                success: true,
            };
        } else {
            const errorText = await createResponse.text();
            return {
                reply: `Failed to create task. Error: ${createResponse.status} - ${errorText}`,
                handledBy: 'salesforce',
                success: false,
            };
        }
    } catch (error) {
        return {
            reply: `Error creating task: ${error instanceof Error ? error.message : 'Unknown error'}`,
            handledBy: 'salesforce',
            success: false,
        };
    }
}

async function handleLeadDeletion(access_token: string, instance_url: string, prompt: string): Promise<AgentOutput> {
    try {
        const leadNameMatch = prompt.match(/delete\s+lead\s+(.+)$/i) || prompt.match(/delete\s+(.+)$/i);
        let searchTerm = leadNameMatch ? leadNameMatch[1].trim() : '';
        
        searchTerm = searchTerm.replace(/^lead\s+/i, '');
        
        
        if (!searchTerm) {
            return {
                reply: 'Please specify which lead to delete. For example: "delete lead John Smith"',
                handledBy: 'salesforce',
                success: false,
            };
        }

        let queryResponse = await fetch(`${instance_url}/services/data/v60.0/query?q=SELECT+Id,Name+FROM+Lead+WHERE+Name='${encodeURIComponent(searchTerm)}'`, {
            headers: {
                'Authorization': `Bearer ${access_token}`,
                'Accept': 'application/json'
            },
        });

        if (!queryResponse.ok) {
            const errorText = await queryResponse.text();
            return {
                reply: `Failed to search for leads. Error: ${queryResponse.status} - ${errorText}`,
                handledBy: 'salesforce',
                success: false,
            };
        }

        let queryData = await queryResponse.json();
        let leads: SalesforceLeadRecord[] = queryData.records || [];


        if (leads.length === 0) {
            queryResponse = await fetch(`${instance_url}/services/data/v60.0/query?q=SELECT+Id,Name+FROM+Lead+WHERE+Name+LIKE+'${encodeURIComponent(searchTerm)}%25'`, {
                headers: {
                    'Authorization': `Bearer ${access_token}`,
                    'Accept': 'application/json'
                },
            });

        if (queryResponse.ok) {
                queryData = await queryResponse.json();
                leads = queryData.records || [];
            }
        }

        if (leads.length === 0) {
            return {
                reply: `No leads found matching "${searchTerm}".`,
                handledBy: 'salesforce',
                success: false,
            };
        }

        let deletedCount = 0;
        const errors = [];

        for (const lead of leads) {
            try {
                const deleteResponse = await fetch(`${instance_url}/services/data/v60.0/sobjects/Lead/${lead.Id}`, {
                    method: 'DELETE',
                    headers: {
                        'Authorization': `Bearer ${access_token}`
                    }
                });

                if (deleteResponse.ok) {
                    deletedCount++;
                } else {
                    const errorText = await deleteResponse.text();
                    errors.push(`${lead.Name || 'Unknown Lead'}: ${errorText}`);
                }
            } catch (error) {
                errors.push(`${lead.Name || 'Unknown Lead'}: ${error instanceof Error ? error.message : 'Unknown error'}`);
            }
        }

        if (deletedCount > 0) {
            let reply = `Successfully deleted ${deletedCount} lead(s) matching "${searchTerm}".`;
            if (errors.length > 0) {
                reply += `\n\nErrors:\n${errors.join('\n')}`;
            }
            return {
                reply,
                handledBy: 'salesforce',
                success: true,
            };
        } else {
            return {
                reply: `Failed to delete any leads. Errors:\n${errors.join('\n')}`,
                handledBy: 'salesforce',
                success: false,
            };
        }
    } catch (error) {
        return {
            reply: `Error deleting leads: ${error instanceof Error ? error.message : 'Unknown error'}`,
            handledBy: 'salesforce',
            success: false,
        };
    }
}

async function handleLeadCreation(access_token: string, instance_url: string, prompt: string): Promise<AgentOutput> {
    try {
        const emailMatch = prompt.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
        const email = emailMatch ? emailMatch[1] : '';
        
        const nameMatch = prompt.match(/named\s+(.+?)(?:\s+with\s+email|\s+email|\s+@)/i);
        const name = nameMatch ? nameMatch[1].trim() : 'New Lead';
        
    
        
        const nameParts = name.trim().split(/\s+/);
        let firstName, lastName;
        
        if (nameParts.length === 1) {
            firstName = nameParts[0];
            lastName = 'Lead';
        } else if (nameParts.length === 2) {
            firstName = nameParts[0];
            lastName = nameParts[1];
        } else {
            firstName = nameParts[0];
            lastName = nameParts.slice(1).join(' ');
        }
        
        
        const leadData = {
            FirstName: firstName,
            LastName: lastName,
            Email: email,
            Company: 'Unknown',
            Status: 'Open - Not Contacted'
        };
        

        const createResponse = await fetch(`${instance_url}/services/data/v60.0/sobjects/Lead`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${access_token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(leadData)
        });

        if (createResponse.ok) {
            const result = await createResponse.json();
            return {
                reply: `Successfully created lead: "${firstName} ${lastName}"${email ? ` (${email})` : ''} (ID: ${result.id}).`,
                handledBy: 'salesforce',
                success: true,
            };
        } else {
            const errorText = await createResponse.text();
            return {
                reply: `Failed to create lead. Error: ${createResponse.status} - ${errorText}`,
                handledBy: 'salesforce',
                success: false,
            };
        }
    } catch (error) {
        return {
            reply: `Error creating lead: ${error instanceof Error ? error.message : 'Unknown error'}`,
            handledBy: 'salesforce',
            success: false,
        };
    }
}

async function handleSalesforceRead(access_token: string, instance_url: string, prompt: string): Promise<AgentOutput> {
    try {
        const lowerPrompt = prompt.toLowerCase();
        let queryData = '';
        let systemMessage = '';

        if (lowerPrompt.includes('lead') || lowerPrompt.includes('leads')) {
            const response = await fetch(`${instance_url}/services/data/v60.0/query?q=SELECT+Id,Name,Company,Email,Status,Phone,CreatedDate+FROM+Lead+ORDER+BY+CreatedDate+DESC+LIMIT+15`, {
                headers: { 'Authorization': `Bearer ${access_token}`, 'Accept': 'application/json' },
            });

            if (!response.ok) throw new Error(`Salesforce API error: ${response.status}`);

            const data = await response.json();
            const records = data.records || [];

            if (records.length === 0) {
                queryData = 'No leads found in Salesforce.';
            } else {
                queryData = `Salesforce Leads (${records.length} found, ordered by newest first):\n` +
                    records.map((record: any, i: number) =>
                        `${i + 1}. ${record.Name || 'No Name'} - ${record.Company || 'No Company'} (${record.Status || 'No Status'}) - ${record.Email || 'No Email'}`
                    ).join('\n');
            }
            systemMessage = 'You are a Salesforce leads assistant.';

        } else if (lowerPrompt.includes('account')) {
            const response = await fetch(`${instance_url}/services/data/v60.0/query?q=SELECT+Id,Name,Type,Industry,Phone,Website,CreatedDate+FROM+Account+ORDER+BY+CreatedDate+DESC+LIMIT+15`, {
                headers: { 'Authorization': `Bearer ${access_token}`, 'Accept': 'application/json' },
            });

            if (!response.ok) throw new Error(`Salesforce API error: ${response.status}`);

            const data = await response.json();
            const records = data.records || [];

            if (records.length === 0) {
                queryData = 'No accounts found in Salesforce.';
            } else {
                queryData = `Salesforce Accounts (${records.length} found, ordered by newest first):\n` +
                    records.map((record: any, i: number) =>
                        `${i + 1}. ${record.Name || 'No Name'} - ${record.Type || 'No Type'} - ${record.Industry || 'No Industry'} - ${record.Phone || 'No Phone'}`
                    ).join('\n');
            }
            systemMessage = 'You are a Salesforce accounts assistant.';

        } else if (lowerPrompt.includes('opportunity') || lowerPrompt.includes('opportunities')) {
            const response = await fetch(`${instance_url}/services/data/v60.0/query?q=SELECT+Id,Name,StageName,Amount,CloseDate,CreatedDate+FROM+Opportunity+ORDER+BY+CreatedDate+DESC+LIMIT+15`, {
                headers: { 'Authorization': `Bearer ${access_token}`, 'Accept': 'application/json' },
            });

            if (!response.ok) throw new Error(`Salesforce API error: ${response.status}`);

            const data = await response.json();
            const records = data.records || [];

            if (records.length === 0) {
                queryData = 'No opportunities found in Salesforce.';
            } else {
                queryData = `Salesforce Opportunities (${records.length} found, ordered by newest first):\n` +
                    records.map((record: any, i: number) =>
                        `${i + 1}. ${record.Name || 'No Name'} - ${record.StageName || 'No Stage'} - $${record.Amount || '0'} - ${record.CloseDate || 'No Close Date'}`
                    ).join('\n');
            }
            systemMessage = 'You are a Salesforce opportunities assistant.';

        } else {
            const response = await fetch(`${instance_url}/services/data/v60.0/query?q=SELECT+Id,Name,Company,Email,Status,CreatedDate+FROM+Lead+ORDER+BY+CreatedDate+DESC+LIMIT+10`, {
                headers: { 'Authorization': `Bearer ${access_token}`, 'Accept': 'application/json' },
            });

            if (!response.ok) throw new Error(`Salesforce API error: ${response.status}`);

            const data = await response.json();
            const records = data.records || [];

            queryData = records.length === 0 ? 'No leads found in Salesforce.' :
                `Salesforce Leads (${records.length} found, ordered by newest first):\n` +
                records.map((record: any, i: number) =>
                    `${i + 1}. ${record.Name || 'No Name'} - ${record.Company || 'No Company'} (${record.Status || 'No Status'}) - ${record.Email || 'No Email'}`
                ).join('\n');
            systemMessage = 'You are a Salesforce assistant.';
        }

        return {
            reply: queryData,
            handledBy: 'salesforce',
            success: true,
        };
    } catch (error) {
        return {
            reply: `Error fetching Salesforce data: ${error instanceof Error ? error.message : 'Unknown error'}`,
            handledBy: 'salesforce',
            success: false,
        };
    }
}


async function handleAccountCreation(access_token: string, instance_url: string, prompt: string): Promise<AgentOutput> {
    try {
        const lowerPrompt = prompt.toLowerCase();
        
        const nameMatch = prompt.match(/create\s+account\s+(.+?)(?:\s+with|\s+in|\s+type|\s+industry|$)/i) ||
                         prompt.match(/add\s+account\s+(.+?)(?:\s+with|\s+in|\s+type|\s+industry|$)/i) ||
                         prompt.match(/new\s+account\s+(.+?)(?:\s+with|\s+in|\s+type|\s+industry|$)/i);
        
        const accountName = nameMatch ? nameMatch[1].trim() : 'New Account';
        
        const typeMatch = prompt.match(/type[:\s]+([^,\n]+)/i);
        const industryMatch = prompt.match(/industry[:\s]+([^,\n]+)/i);
        const phoneMatch = prompt.match(/(\+?[\d\s\-\(\)]+)/);
        const websiteMatch = prompt.match(/(https?:\/\/[^\s]+)/i);
        
        const accountData: any = {
            Name: accountName,
            Type: typeMatch ? typeMatch[1].trim() : 'Customer - Direct',
            Industry: industryMatch ? industryMatch[1].trim() : 'Technology',
        };
        
        if (phoneMatch) accountData.Phone = phoneMatch[1].trim();
        if (websiteMatch) accountData.Website = websiteMatch[1].trim();
        
        const createResponse = await fetch(`${instance_url}/services/data/v60.0/sobjects/Account`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${access_token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(accountData)
        });

        if (createResponse.ok) {
            const result = await createResponse.json();
            return {
                reply: `✅ Successfully created account "${accountName}" (ID: ${result.id}).\n\nAccount Details:\n• Name: ${accountName}\n• Type: ${accountData.Type}\n• Industry: ${accountData.Industry}${accountData.Phone ? `\n• Phone: ${accountData.Phone}` : ''}${accountData.Website ? `\n• Website: ${accountData.Website}` : ''}`,
                handledBy: 'salesforce',
                success: true,
            };
        } else {
            const errorText = await createResponse.text();
            return {
                reply: `❌ Failed to create account. Error: ${createResponse.status} - ${errorText}`,
                handledBy: 'salesforce',
                success: false,
            };
        }
    } catch (error) {
        return {
            reply: `❌ Error creating account: ${error instanceof Error ? error.message : 'Unknown error'}`,
            handledBy: 'salesforce',
            success: false,
        };
    }
}

async function handleAccountUpdate(access_token: string, instance_url: string, prompt: string): Promise<AgentOutput> {
    try {
        const lowerPrompt = prompt.toLowerCase();
        
        const nameMatch = prompt.match(/update\s+account\s+(.+?)(?:\s+with|\s+set|\s+to|$)/i) ||
                         prompt.match(/edit\s+account\s+(.+?)(?:\s+with|\s+set|\s+to|$)/i) ||
                         prompt.match(/modify\s+account\s+(.+?)(?:\s+with|\s+set|\s+to|$)/i);
        
        if (!nameMatch) {
            return {
                reply: 'Please specify which account to update. For example: "Update account ABC Corp with industry Technology"',
                handledBy: 'salesforce',
                success: false,
            };
        }
        
        const accountName = nameMatch[1].trim();
        
        // First, find the account
        const searchQuery = `SELECT Id, Name FROM Account WHERE Name LIKE '%${accountName}%' LIMIT 5`;
        const searchResponse = await fetch(`${instance_url}/services/data/v60.0/query?q=${encodeURIComponent(searchQuery)}`, {
            headers: { 'Authorization': `Bearer ${access_token}`, 'Accept': 'application/json' },
        });

        if (!searchResponse.ok) {
            return {
                reply: `Failed to search for accounts. Error: ${searchResponse.status}`,
                handledBy: 'salesforce',
                success: false,
            };
        }

        const searchData = await searchResponse.json();
        const accounts = searchData.records || [];

        if (accounts.length === 0) {
            return {
                reply: `No account found with name containing "${accountName}".`,
                handledBy: 'salesforce',
                success: false,
            };
        }

        if (accounts.length > 1) {
            const accountList = accounts.map((account: any, i: number) => 
                `${i + 1}. ${account.Name} (ID: ${account.Id})`
            ).join('\n');
            
            return {
                reply: `Multiple accounts found with name containing "${accountName}":\n${accountList}\n\nPlease be more specific with the account name.`,
                handledBy: 'salesforce',
                success: false,
            };
        }

        const accountToUpdate = accounts[0];
        
        // Extract update fields
        const updateData: any = {};
        
        const typeMatch = prompt.match(/type[:\s]+([^,\n]+)/i);
        const industryMatch = prompt.match(/industry[:\s]+([^,\n]+)/i);
        const phoneMatch = prompt.match(/(\+?[\d\s\-\(\)]+)/);
        const websiteMatch = prompt.match(/(https?:\/\/[^\s]+)/i);
        
        if (typeMatch) updateData.Type = typeMatch[1].trim();
        if (industryMatch) updateData.Industry = industryMatch[1].trim();
        if (phoneMatch) updateData.Phone = phoneMatch[1].trim();
        if (websiteMatch) updateData.Website = websiteMatch[1].trim();
        
        if (Object.keys(updateData).length === 0) {
            return {
                reply: 'Please specify what to update. For example: "Update account ABC Corp with industry Technology and type Customer"',
                handledBy: 'salesforce',
                success: false,
            };
        }
        
        const updateResponse = await fetch(`${instance_url}/services/data/v60.0/sobjects/Account/${accountToUpdate.Id}`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${access_token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(updateData)
        });

        if (updateResponse.ok) {
            const updatedFields = Object.entries(updateData).map(([key, value]) => `• ${key}: ${value}`).join('\n');
            return {
                reply: `✅ Successfully updated account "${accountToUpdate.Name}" (ID: ${accountToUpdate.Id}).\n\nUpdated Fields:\n${updatedFields}`,
                handledBy: 'salesforce',
                success: true,
            };
        } else {
            const errorText = await updateResponse.text();
            return {
                reply: `❌ Failed to update account. Error: ${updateResponse.status} - ${errorText}`,
                handledBy: 'salesforce',
                success: false,
            };
        }
    } catch (error) {
        return {
            reply: `❌ Error updating account: ${error instanceof Error ? error.message : 'Unknown error'}`,
            handledBy: 'salesforce',
            success: false,
        };
    }
}

async function handleAccountDeletion(access_token: string, instance_url: string, prompt: string): Promise<AgentOutput> {
    try {
        const lowerPrompt = prompt.toLowerCase();
        
        const nameMatch = prompt.match(/delete\s+account\s+(.+?)$/i) ||
                         prompt.match(/remove\s+account\s+(.+?)$/i) ||
                         prompt.match(/trash\s+account\s+(.+?)$/i) ||
                         prompt.match(/delete\s+(.+?)$/i);
        
        if (!nameMatch) {
            return {
                reply: 'Please specify which account to delete. For example: "Delete account ABC Corp"',
                handledBy: 'salesforce',
                success: false,
            };
        }
        
        const accountName = nameMatch[1].trim();
        
        const searchQuery = `SELECT Id, Name FROM Account WHERE Name LIKE '%${accountName}%' LIMIT 5`;
        const searchResponse = await fetch(`${instance_url}/services/data/v60.0/query?q=${encodeURIComponent(searchQuery)}`, {
            headers: { 'Authorization': `Bearer ${access_token}`, 'Accept': 'application/json' },
        });

        if (!searchResponse.ok) {
            return {
                reply: `Failed to search for accounts. Error: ${searchResponse.status}`,
                handledBy: 'salesforce',
                success: false,
            };
        }

        const searchData = await searchResponse.json();
        const accounts = searchData.records || [];

        if (accounts.length === 0) {
            return {
                reply: `No account found with name containing "${accountName}".`,
                handledBy: 'salesforce',
                success: false,
            };
        }

        if (accounts.length > 1) {
            const accountList = accounts.map((account: any, i: number) => 
                `${i + 1}. ${account.Name} (ID: ${account.Id})`
            ).join('\n');
            
            return {
                reply: `Multiple accounts found with name containing "${accountName}":\n${accountList}\n\nPlease be more specific with the account name.`,
                handledBy: 'salesforce',
                success: false,
            };
        }

        const accountToDelete = accounts[0];
        
        const deleteResponse = await fetch(`${instance_url}/services/data/v60.0/sobjects/Account/${accountToDelete.Id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${access_token}`
            }
        });

        if (deleteResponse.ok) {
            return {
                reply: `✅ Successfully deleted account "${accountToDelete.Name}" (ID: ${accountToDelete.Id}) from Salesforce.`,
                handledBy: 'salesforce',
                success: true,
            };
        } else {
            const errorText = await deleteResponse.text();
            return {
                reply: `❌ Failed to delete account. Error: ${deleteResponse.status} - ${errorText}`,
                handledBy: 'salesforce',
                success: false,
            };
        }
    } catch (error) {
        return {
            reply: `❌ Error deleting account: ${error instanceof Error ? error.message : 'Unknown error'}`,
            handledBy: 'salesforce',
            success: false,
        };
    }
}


async function handleOpportunityCreation(access_token: string, instance_url: string, prompt: string): Promise<AgentOutput> {
    try {
        const lowerPrompt = prompt.toLowerCase();
        
        const nameMatch = prompt.match(/create\s+opportunity\s+(.+?)(?:\s+with|\s+stage|\s+amount|\s+date|$)/i) ||
                         prompt.match(/add\s+opportunity\s+(.+?)(?:\s+with|\s+stage|\s+amount|\s+date|$)/i) ||
                         prompt.match(/new\s+opportunity\s+(.+?)(?:\s+with|\s+stage|\s+amount|\s+date|$)/i);
        
        const opportunityName = nameMatch ? nameMatch[1].trim() : 'New Opportunity';
        
        const stageMatch = prompt.match(/stage[:\s]+([^,\n]+)/i);
        const amountMatch = prompt.match(/amount[:\s]+\$?([\d,]+)/i);
        const dateMatch = prompt.match(/date[:\s]+([^,\n]+)/i);
        
        const opportunityData: any = {
            Name: opportunityName,
            StageName: stageMatch ? stageMatch[1].trim() : 'Prospecting',
            Amount: amountMatch ? parseFloat(amountMatch[1].replace(/,/g, '')) : 0,
            CloseDate: dateMatch ? new Date(dateMatch[1].trim()).toISOString().split('T')[0] : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 days from now
        };
        
        const createResponse = await fetch(`${instance_url}/services/data/v60.0/sobjects/Opportunity`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${access_token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(opportunityData)
        });

        if (createResponse.ok) {
            const result = await createResponse.json();
            return {
                reply: `✅ Successfully created opportunity "${opportunityName}" (ID: ${result.id}).\n\nOpportunity Details:\n• Name: ${opportunityName}\n• Stage: ${opportunityData.StageName}\n• Amount: $${opportunityData.Amount.toLocaleString()}\n• Close Date: ${opportunityData.CloseDate}`,
                handledBy: 'salesforce',
                success: true,
            };
        } else {
            const errorText = await createResponse.text();
            return {
                reply: `❌ Failed to create opportunity. Error: ${createResponse.status} - ${errorText}`,
                handledBy: 'salesforce',
                success: false,
            };
        }
    } catch (error) {
        return {
            reply: `❌ Error creating opportunity: ${error instanceof Error ? error.message : 'Unknown error'}`,
            handledBy: 'salesforce',
            success: false,
        };
    }
}

async function handleOpportunityUpdate(access_token: string, instance_url: string, prompt: string): Promise<AgentOutput> {
    try {
        const lowerPrompt = prompt.toLowerCase();
        
        // Extract opportunity name
        const nameMatch = prompt.match(/update\s+opportunity\s+(.+?)(?:\s+with|\s+set|\s+to|$)/i) ||
                         prompt.match(/edit\s+opportunity\s+(.+?)(?:\s+with|\s+set|\s+to|$)/i) ||
                         prompt.match(/modify\s+opportunity\s+(.+?)(?:\s+with|\s+set|\s+to|$)/i);
        
        if (!nameMatch) {
            return {
                reply: 'Please specify which opportunity to update. For example: "Update opportunity ABC Deal with stage Negotiation"',
                handledBy: 'salesforce',
                success: false,
            };
        }
        
        const opportunityName = nameMatch[1].trim();
        
        const searchQuery = `SELECT Id, Name FROM Opportunity WHERE Name LIKE '%${opportunityName}%' LIMIT 5`;
        const searchResponse = await fetch(`${instance_url}/services/data/v60.0/query?q=${encodeURIComponent(searchQuery)}`, {
            headers: { 'Authorization': `Bearer ${access_token}`, 'Accept': 'application/json' },
        });

        if (!searchResponse.ok) {
            return {
                reply: `Failed to search for opportunities. Error: ${searchResponse.status}`,
                handledBy: 'salesforce',
                success: false,
            };
        }

        const searchData = await searchResponse.json();
        const opportunities = searchData.records || [];

        if (opportunities.length === 0) {
            return {
                reply: `No opportunity found with name containing "${opportunityName}".`,
                handledBy: 'salesforce',
                success: false,
            };
        }

        if (opportunities.length > 1) {
            const opportunityList = opportunities.map((opportunity: any, i: number) => 
                `${i + 1}. ${opportunity.Name} (ID: ${opportunity.Id})`
            ).join('\n');
            
            return {
                reply: `Multiple opportunities found with name containing "${opportunityName}":\n${opportunityList}\n\nPlease be more specific with the opportunity name.`,
                handledBy: 'salesforce',
                success: false,
            };
        }

        const opportunityToUpdate = opportunities[0];
        
        // Extract update fields
        const updateData: any = {};
        
        const stageMatch = prompt.match(/stage[:\s]+([^,\n]+)/i);
        const amountMatch = prompt.match(/amount[:\s]+\$?([\d,]+)/i);
        const dateMatch = prompt.match(/date[:\s]+([^,\n]+)/i);
        
        if (stageMatch) updateData.StageName = stageMatch[1].trim();
        if (amountMatch) updateData.Amount = parseFloat(amountMatch[1].replace(/,/g, ''));
        if (dateMatch) updateData.CloseDate = new Date(dateMatch[1].trim()).toISOString().split('T')[0];
        
        if (Object.keys(updateData).length === 0) {
            return {
                reply: 'Please specify what to update. For example: "Update opportunity ABC Deal with stage Negotiation and amount $50000"',
                handledBy: 'salesforce',
                success: false,
            };
        }
        
        const updateResponse = await fetch(`${instance_url}/services/data/v60.0/sobjects/Opportunity/${opportunityToUpdate.Id}`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${access_token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(updateData)
        });

        if (updateResponse.ok) {
            const updatedFields = Object.entries(updateData).map(([key, value]) => `• ${key}: ${value}`).join('\n');
            return {
                reply: `✅ Successfully updated opportunity "${opportunityToUpdate.Name}" (ID: ${opportunityToUpdate.Id}).\n\nUpdated Fields:\n${updatedFields}`,
                handledBy: 'salesforce',
                success: true,
            };
        } else {
            const errorText = await updateResponse.text();
            return {
                reply: `❌ Failed to update opportunity. Error: ${updateResponse.status} - ${errorText}`,
                handledBy: 'salesforce',
                success: false,
            };
        }
    } catch (error) {
        return {
            reply: `❌ Error updating opportunity: ${error instanceof Error ? error.message : 'Unknown error'}`,
            handledBy: 'salesforce',
            success: false,
        };
    }
}

async function handleOpportunityDeletion(access_token: string, instance_url: string, prompt: string): Promise<AgentOutput> {
    try {
        const lowerPrompt = prompt.toLowerCase();
        
        const nameMatch = prompt.match(/delete\s+opportunity\s+(.+?)$/i) ||
                         prompt.match(/remove\s+opportunity\s+(.+?)$/i) ||
                         prompt.match(/trash\s+opportunity\s+(.+?)$/i) ||
                         prompt.match(/delete\s+(.+?)$/i);
        
        if (!nameMatch) {
            return {
                reply: 'Please specify which opportunity to delete. For example: "Delete opportunity ABC Deal"',
                handledBy: 'salesforce',
                success: false,
            };
        }
        
        const opportunityName = nameMatch[1].trim();
        
        const searchQuery = `SELECT Id, Name FROM Opportunity WHERE Name LIKE '%${opportunityName}%' LIMIT 5`;
        const searchResponse = await fetch(`${instance_url}/services/data/v60.0/query?q=${encodeURIComponent(searchQuery)}`, {
            headers: { 'Authorization': `Bearer ${access_token}`, 'Accept': 'application/json' },
        });

        if (!searchResponse.ok) {
            return {
                reply: `Failed to search for opportunities. Error: ${searchResponse.status}`,
                handledBy: 'salesforce',
                success: false,
            };
        }

        const searchData = await searchResponse.json();
        const opportunities = searchData.records || [];

        if (opportunities.length === 0) {
            return {
                reply: `No opportunity found with name containing "${opportunityName}".`,
                handledBy: 'salesforce',
                success: false,
            };
        }

        if (opportunities.length > 1) {
            const opportunityList = opportunities.map((opportunity: any, i: number) => 
                `${i + 1}. ${opportunity.Name} (ID: ${opportunity.Id})`
            ).join('\n');
            
            return {
                reply: `Multiple opportunities found with name containing "${opportunityName}":\n${opportunityList}\n\nPlease be more specific with the opportunity name.`,
                handledBy: 'salesforce',
                success: false,
            };
        }

        const opportunityToDelete = opportunities[0];
        
        const deleteResponse = await fetch(`${instance_url}/services/data/v60.0/sobjects/Opportunity/${opportunityToDelete.Id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${access_token}`
            }
        });

        if (deleteResponse.ok) {
            return {
                reply: `✅ Successfully deleted opportunity "${opportunityToDelete.Name}" (ID: ${opportunityToDelete.Id}) from Salesforce.`,
                handledBy: 'salesforce',
                success: true,
            };
        } else {
            const errorText = await deleteResponse.text();
            return {
                reply: `❌ Failed to delete opportunity. Error: ${deleteResponse.status} - ${errorText}`,
                handledBy: 'salesforce',
                success: false,
            };
        }
    } catch (error) {
        return {
            reply: `❌ Error deleting opportunity: ${error instanceof Error ? error.message : 'Unknown error'}`,
            handledBy: 'salesforce',
            success: false,
        };
    }
}