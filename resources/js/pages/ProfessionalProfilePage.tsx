import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';

interface UserProfile {
  id?: number;
  user_id: number;
  professional_type: 'MD' | 'PA' | 'NP' | 'office_admin' | 'hospital_admin';
  medical_specialty?: string;
  license_number?: string;
  years_experience: number;
  board_certified: boolean;
  hospital_affiliations: string[];
  contact_phone: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  preferred_name: string;
  bio: string;
  availability_notes: string;
}

interface MedicalSpecialty {
  id: string;
  name: string;
  category: 'primary_care' | 'specialty' | 'surgery' | 'emergency' | 'other';
}

const medicalSpecialties: MedicalSpecialty[] = [
  // Primary Care
  { id: 'family_medicine', name: 'Family Medicine', category: 'primary_care' },
  { id: 'internal_medicine', name: 'Internal Medicine', category: 'primary_care' },
  { id: 'pediatrics', name: 'Pediatrics', category: 'primary_care' },
  { id: 'geriatrics', name: 'Geriatrics', category: 'primary_care' },

  // Emergency & Critical Care
  { id: 'emergency_medicine', name: 'Emergency Medicine', category: 'emergency' },
  { id: 'critical_care', name: 'Critical Care/ICU', category: 'emergency' },
  { id: 'trauma_surgery', name: 'Trauma Surgery', category: 'emergency' },
  { id: 'anesthesiology', name: 'Anesthesiology', category: 'emergency' },

  // Surgical Specialties
  { id: 'general_surgery', name: 'General Surgery', category: 'surgery' },
  { id: 'orthopedic_surgery', name: 'Orthopedic Surgery', category: 'surgery' },
  { id: 'neurosurgery', name: 'Neurosurgery', category: 'surgery' },
  { id: 'cardiac_surgery', name: 'Cardiac Surgery', category: 'surgery' },
  { id: 'plastic_surgery', name: 'Plastic Surgery', category: 'surgery' },
  { id: 'urology', name: 'Urology', category: 'surgery' },
  { id: 'gynecology', name: 'Gynecology/Obstetrics', category: 'surgery' },

  // Medical Specialties
  { id: 'cardiology', name: 'Cardiology', category: 'specialty' },
  { id: 'pulmonology', name: 'Pulmonology', category: 'specialty' },
  { id: 'gastroenterology', name: 'Gastroenterology', category: 'specialty' },
  { id: 'nephrology', name: 'Nephrology', category: 'specialty' },
  { id: 'endocrinology', name: 'Endocrinology', category: 'specialty' },
  { id: 'rheumatology', name: 'Rheumatology', category: 'specialty' },
  { id: 'oncology', name: 'Oncology', category: 'specialty' },
  { id: 'hematology', name: 'Hematology', category: 'specialty' },
  { id: 'infectious_disease', name: 'Infectious Disease', category: 'specialty' },
  { id: 'neurology', name: 'Neurology', category: 'specialty' },
  { id: 'psychiatry', name: 'Psychiatry', category: 'specialty' },
  { id: 'dermatology', name: 'Dermatology', category: 'specialty' },
  { id: 'radiology', name: 'Radiology', category: 'specialty' },
  { id: 'pathology', name: 'Pathology', category: 'specialty' },
  { id: 'ophthalmology', name: 'Ophthalmology', category: 'specialty' },
  { id: 'otolaryngology', name: 'Otolaryngology (ENT)', category: 'specialty' },

  // Other
  { id: 'pain_management', name: 'Pain Management', category: 'other' },
  { id: 'hospice_palliative', name: 'Hospice & Palliative Medicine', category: 'other' },
  { id: 'sports_medicine', name: 'Sports Medicine', category: 'other' },
  { id: 'occupational_medicine', name: 'Occupational Medicine', category: 'other' },
  { id: 'other', name: 'Other/Multiple Specialties', category: 'other' }
];

const ProfessionalProfilePage: React.FC = () => {
  const { user, token } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user]);

  const fetchProfile = async () => {
    try {
      const response = await axios.get('/api/profile', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProfile(response.data.profile);
    } catch (error: any) {
      if (error.response?.status === 404) {
        // No profile exists, create default
        setProfile({
          user_id: user!.id,
          professional_type: 'MD',
          years_experience: 0,
          board_certified: false,
          hospital_affiliations: [],
          contact_phone: '',
          emergency_contact_name: '',
          emergency_contact_phone: '',
          preferred_name: user?.name || '',
          bio: '',
          availability_notes: ''
        });
      } else {
        setError('Failed to load profile');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!profile) return;
    
    setSaving(true);
    setError(null);
    
    try {
      await axios.post('/api/profile', profile, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSuccessMessage('Profile saved successfully!');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (error: any) {
      setError(error.response?.data?.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const updateProfile = (updates: Partial<UserProfile>) => {
    if (profile) {
      setProfile({ ...profile, ...updates });
    }
  };

  const addHospitalAffiliation = () => {
    if (profile) {
      updateProfile({ hospital_affiliations: [...profile.hospital_affiliations, ''] });
    }
  };

  const updateHospitalAffiliation = (index: number, value: string) => {
    if (profile) {
      const updated = [...profile.hospital_affiliations];
      updated[index] = value;
      updateProfile({ hospital_affiliations: updated });
    }
  };

  const removeHospitalAffiliation = (index: number) => {
    if (profile) {
      const updated = profile.hospital_affiliations.filter((_, i) => i !== index);
      updateProfile({ hospital_affiliations: updated });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="loading-spinner-enhanced mb-4"></div>
          <p className="text-gray-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Failed to load profile</p>
        </div>
      </div>
    );
  }

  const isMedicalProfessional = ['MD', 'PA', 'NP'].includes(profile.professional_type);
  const specialtyCategories = Array.from(new Set(medicalSpecialties.map(s => s.category)));

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="header-enhanced">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-6">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center mr-4">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Professional Profile</h1>
                <p className="text-gray-600">Complete your professional information</p>
              </div>
            </div>
            
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn-enhanced disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? (
                <>
                  <div className="loading-spinner-enhanced mr-2 w-4 h-4"></div>
                  Saving...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Save Profile
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Notifications */}
      {(error || successMessage) && (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl animate-fade-in">
              <div className="flex items-center">
                <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {error}
              </div>
            </div>
          )}
          {successMessage && (
            <div className="mb-4 p-4 bg-green-50 border border-green-200 text-green-700 rounded-xl animate-fade-in">
              <div className="flex items-center">
                <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                {successMessage}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-4xl mx-auto py-8 sm:px-6 lg:px-8">
        <div className="px-4">
          <div className="card-enhanced">
            <div className="p-6 space-y-8">
              {/* Basic Information */}
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">Basic Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Preferred Name
                    </label>
                    <input
                      type="text"
                      value={profile.preferred_name}
                      onChange={(e) => updateProfile({ preferred_name: e.target.value })}
                      className="input-enhanced w-full"
                      placeholder="How you'd like to be addressed"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Professional Type
                    </label>
                    <select
                      value={profile.professional_type}
                      onChange={(e) => updateProfile({ professional_type: e.target.value as any })}
                      className="input-enhanced w-full"
                    >
                      <option value="MD">Medical Doctor (MD)</option>
                      <option value="PA">Physician Assistant (PA)</option>
                      <option value="NP">Nurse Practitioner (NP)</option>
                      <option value="office_admin">Office Administrator</option>
                      <option value="hospital_admin">Hospital Administrator</option>
                    </select>
                  </div>

                  {isMedicalProfessional && (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Medical Specialty
                        </label>
                        <select
                          value={profile.medical_specialty || ''}
                          onChange={(e) => updateProfile({ medical_specialty: e.target.value })}
                          className="input-enhanced w-full"
                        >
                          <option value="">Select specialty...</option>
                          {specialtyCategories.map(category => (
                            <optgroup key={category} label={category.replace('_', ' ').toUpperCase()}>
                              {medicalSpecialties
                                .filter(s => s.category === category)
                                .map(specialty => (
                                  <option key={specialty.id} value={specialty.id}>
                                    {specialty.name}
                                  </option>
                                ))
                              }
                            </optgroup>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          License Number
                        </label>
                        <input
                          type="text"
                          value={profile.license_number || ''}
                          onChange={(e) => updateProfile({ license_number: e.target.value })}
                          className="input-enhanced w-full"
                          placeholder="Professional license number"
                        />
                      </div>
                    </>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Years of Experience
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="50"
                      value={profile.years_experience}
                      onChange={(e) => updateProfile({ years_experience: parseInt(e.target.value) || 0 })}
                      className="input-enhanced w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Contact Phone
                    </label>
                    <input
                      type="tel"
                      value={profile.contact_phone}
                      onChange={(e) => updateProfile({ contact_phone: e.target.value })}
                      className="input-enhanced w-full"
                      placeholder="(555) 123-4567"
                    />
                  </div>
                </div>

                {isMedicalProfessional && (
                  <div className="mt-6">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={profile.board_certified}
                        onChange={(e) => updateProfile({ board_certified: e.target.checked })}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="ml-2 text-sm text-gray-700">Board Certified</span>
                    </label>
                  </div>
                )}
              </div>

              {/* Hospital Affiliations */}
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">Hospital Affiliations</h3>
                <div className="space-y-3">
                  {profile.hospital_affiliations.map((affiliation, index) => (
                    <div key={index} className="flex items-center space-x-3">
                      <input
                        type="text"
                        value={affiliation}
                        onChange={(e) => updateHospitalAffiliation(index, e.target.value)}
                        placeholder="Hospital or clinic name"
                        className="input-enhanced flex-1"
                      />
                      <button
                        onClick={() => removeHospitalAffiliation(index)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  ))}
                  <button
                    onClick={addHospitalAffiliation}
                    className="w-full p-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-gray-400 hover:text-gray-700 transition-colors"
                  >
                    <svg className="w-5 h-5 mx-auto mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    Add Hospital Affiliation
                  </button>
                </div>
              </div>

              {/* Emergency Contact */}
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">Emergency Contact</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Emergency Contact Name
                    </label>
                    <input
                      type="text"
                      value={profile.emergency_contact_name}
                      onChange={(e) => updateProfile({ emergency_contact_name: e.target.value })}
                      className="input-enhanced w-full"
                      placeholder="Full name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Emergency Contact Phone
                    </label>
                    <input
                      type="tel"
                      value={profile.emergency_contact_phone}
                      onChange={(e) => updateProfile({ emergency_contact_phone: e.target.value })}
                      className="input-enhanced w-full"
                      placeholder="(555) 123-4567"
                    />
                  </div>
                </div>
              </div>

              {/* Bio & Notes */}
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">Additional Information</h3>
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Professional Bio
                    </label>
                    <textarea
                      value={profile.bio}
                      onChange={(e) => updateProfile({ bio: e.target.value })}
                      placeholder="Brief professional background, areas of expertise, etc."
                      className="input-enhanced w-full min-h-[100px] resize-y"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Availability Notes
                    </label>
                    <textarea
                      value={profile.availability_notes}
                      onChange={(e) => updateProfile({ availability_notes: e.target.value })}
                      placeholder="Any special availability considerations, preferred shift patterns, etc."
                      className="input-enhanced w-full min-h-[80px] resize-y"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default ProfessionalProfilePage;
