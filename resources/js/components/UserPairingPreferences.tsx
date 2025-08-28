import React, { useState, useEffect } from 'react';

interface AvailablePartner {
  id: number;
  name: string;
  professional_type: string;
  professional_type_display: string;
  specialty?: string;
  years_experience?: number;
}

interface CurrentPreference {
  id: number;
  partner_id: number;
  partner_name: string;
  preference_rank: number;
  relationship_type: string;
  notes?: string;
}

interface PairingRule {
  requires_pairing_with: string;
  pairing_method: string;
  strict_pairing: boolean;
}

interface UserPairingPreferencesProps {
  groupId: number;
  roleId: number;
  roleName: string;
  onPreferencesSaved?: () => void;
}

const UserPairingPreferences: React.FC<UserPairingPreferencesProps> = ({ 
  groupId, 
  roleId, 
  roleName, 
  onPreferencesSaved 
}) => {
  const [requiresPairing, setRequiresPairing] = useState(false);
  const [pairingRule, setPairingRule] = useState<PairingRule | null>(null);
  const [availablePartners, setAvailablePartners] = useState<AvailablePartner[]>([]);
  const [currentPreferences, setCurrentPreferences] = useState<CurrentPreference[]>([]);
  const [preferences, setPreferences] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [groupId, roleId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/groups/${groupId}/roles/${roleId}/pairing-preferences`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to load pairing preferences');
      }

      const data = await response.json();
      
      setRequiresPairing(data.requires_pairing);
      if (data.requires_pairing) {
        setPairingRule(data.pairing_rule);
        setAvailablePartners(data.available_partners);
        setCurrentPreferences(data.current_preferences);
        
        // Initialize preferences form with current preferences
        setPreferences(data.current_preferences.map((pref: CurrentPreference) => ({
          partner_id: pref.partner_id,
          preference_rank: pref.preference_rank,
          relationship_type: pref.relationship_type,
          notes: pref.notes || '',
        })));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const addPreference = () => {
    setPreferences([
      ...preferences,
      {
        partner_id: '',
        preference_rank: preferences.length + 1,
        relationship_type: 'professional',
        notes: '',
      }
    ]);
  };

  const updatePreference = (index: number, field: string, value: any) => {
    const updated = [...preferences];
    updated[index] = { ...updated[index], [field]: value };
    setPreferences(updated);
  };

  const removePreference = (index: number) => {
    const updated = preferences.filter((_, i) => i !== index);
    // Update ranks
    updated.forEach((pref, i) => {
      pref.preference_rank = i + 1;
    });
    setPreferences(updated);
  };

  const movePreference = (index: number, direction: 'up' | 'down') => {
    if (
      (direction === 'up' && index === 0) ||
      (direction === 'down' && index === preferences.length - 1)
    ) {
      return;
    }

    const updated = [...preferences];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    
    // Swap preferences
    [updated[index], updated[targetIndex]] = [updated[targetIndex], updated[index]];
    
    // Update ranks
    updated.forEach((pref, i) => {
      pref.preference_rank = i + 1;
    });
    
    setPreferences(updated);
  };

  const savePreferences = async () => {
    try {
      setSaving(true);
      setError(null);

      // Filter out empty preferences and validate
      const validPreferences = preferences.filter(pref => pref.partner_id);
      
      if (validPreferences.length === 0) {
        setError('Please select at least one preferred partner');
        return;
      }

      const response = await fetch(`/api/groups/${groupId}/roles/${roleId}/pairing-preferences`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          preferences: validPreferences,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to save preferences');
      }

      await loadData();
      onPreferencesSaved?.();
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save preferences');
    } finally {
      setSaving(false);
    }
  };

  const getPartnerName = (partnerId: number) => {
    const partner = availablePartners.find(p => p.id === partnerId);
    return partner ? partner.name : '';
  };

  const getUsedPartnerIds = () => {
    return preferences
      .filter(pref => pref.partner_id)
      .map(pref => parseInt(pref.partner_id));
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-32">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!requiresPairing) {
    return (
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-center">
        <p className="text-sm text-gray-600">No pairing required for this role.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h4 className="text-lg font-medium text-gray-900">
          Pairing Preferences: {roleName}
        </h4>
        <p className="text-sm text-gray-600 mt-1">
          This role requires pairing with {pairingRule?.requires_pairing_with === 'md' ? 'Medical Doctors' : 'Advanced Practice Providers'}.
          {pairingRule?.strict_pairing && (
            <span className="text-red-600 font-medium"> Pairing is strictly required.</span>
          )}
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <div className="flex justify-between items-center mb-4">
          <h5 className="font-medium text-gray-900">Your Preferred Partners</h5>
          <button
            onClick={addPreference}
            disabled={getUsedPartnerIds().length >= availablePartners.length}
            className="text-sm text-blue-600 hover:text-blue-800 disabled:text-gray-400"
          >
            + Add Preference
          </button>
        </div>

        <div className="space-y-3">
          {preferences.map((preference, index) => {
            const usedIds = getUsedPartnerIds();
            const currentUsedIds = usedIds.filter(id => id !== parseInt(preference.partner_id));

            return (
              <div key={index} className="flex items-center space-x-3 p-3 border border-gray-200 rounded-md">
                <div className="flex flex-col items-center">
                  <span className="text-xs text-gray-500 mb-1">Rank</span>
                  <div className="flex flex-col space-y-1">
                    <button
                      onClick={() => movePreference(index, 'up')}
                      disabled={index === 0}
                      className="text-xs text-gray-400 hover:text-gray-600 disabled:opacity-30"
                    >
                      ↑
                    </button>
                    <span className="text-sm font-medium text-center">{preference.preference_rank}</span>
                    <button
                      onClick={() => movePreference(index, 'down')}
                      disabled={index === preferences.length - 1}
                      className="text-xs text-gray-400 hover:text-gray-600 disabled:opacity-30"
                    >
                      ↓
                    </button>
                  </div>
                </div>

                <div className="flex-1">
                  <select
                    value={preference.partner_id}
                    onChange={(e) => updatePreference(index, 'partner_id', e.target.value)}
                    className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  >
                    <option value="">Select a partner</option>
                    {availablePartners
                      .filter(partner => 
                        !currentUsedIds.includes(partner.id) || 
                        partner.id === parseInt(preference.partner_id)
                      )
                      .map(partner => (
                        <option key={partner.id} value={partner.id}>
                          {partner.name} ({partner.professional_type_display})
                          {partner.specialty && ` - ${partner.specialty}`}
                        </option>
                      ))
                    }
                  </select>
                </div>

                <div className="w-32">
                  <select
                    value={preference.relationship_type}
                    onChange={(e) => updatePreference(index, 'relationship_type', e.target.value)}
                    className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  >
                    <option value="professional">Professional</option>
                    <option value="mentor">Mentor</option>
                    <option value="familiar">Familiar</option>
                  </select>
                </div>

                <div className="w-40">
                  <input
                    type="text"
                    value={preference.notes}
                    onChange={(e) => updatePreference(index, 'notes', e.target.value)}
                    placeholder="Notes (optional)"
                    className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  />
                </div>

                <button
                  onClick={() => removePreference(index)}
                  className="text-red-600 hover:text-red-800"
                >
                  Remove
                </button>
              </div>
            );
          })}

          {preferences.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <p>No pairing preferences set.</p>
              <p className="text-sm">Click "Add Preference" to get started.</p>
            </div>
          )}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={savePreferences}
            disabled={saving || preferences.filter(p => p.partner_id).length === 0}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Pairing Preferences'}
          </button>
        </div>
      </div>

      {availablePartners.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h5 className="font-medium text-blue-900 mb-2">Available Partners</h5>
          <div className="text-sm text-blue-800">
            <p className="mb-1">{availablePartners.length} available {pairingRule?.requires_pairing_with === 'md' ? 'doctors' : 'providers'}:</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-1">
              {availablePartners.map(partner => (
                <div key={partner.id} className="flex justify-between">
                  <span>{partner.name}</span>
                  <span className="text-blue-600">
                    {partner.specialty || partner.professional_type_display}
                    {partner.years_experience && ` (${partner.years_experience}y)`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserPairingPreferences;
