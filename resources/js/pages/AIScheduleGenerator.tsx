import React, { useState, useEffect } from 'react';
import { 
  SparklesIcon, 
  ChartBarIcon, 
  BeakerIcon,
  ClockIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';

interface OptimizationStrategy {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  color: string;
}

interface GeneratedSchedule {
  id: number;
  name: string;
  optimization_strategy: string;
  overall_score: number;
  score_breakdown: {
    fairness: number;
    preferences: number;
    workload: number;
    coverage: number;
    constraints: number;
  };
  status: string;
  has_conflicts: boolean;
  can_be_published: boolean;
  duration_days: number;
  created_at: string;
}

interface AIScheduleGeneratorProps {
  groupId: number;
}

const optimizationStrategies: OptimizationStrategy[] = [
  {
    id: 'fairness',
    name: 'Fairness First',
    description: 'Prioritizes equal distribution of shifts among all providers',
    icon: <ChartBarIcon className="w-5 h-5" />,
    color: 'bg-blue-500'
  },
  {
    id: 'workload',
    name: 'Workload Balance',
    description: 'Optimizes for balanced workload and resource utilization',
    icon: <ClockIcon className="w-5 h-5" />,
    color: 'bg-green-500'
  },
  {
    id: 'preferences',
    name: 'Preference Satisfaction',
    description: 'Maximizes individual provider preferences and satisfaction',
    icon: <SparklesIcon className="w-5 h-5" />,
    color: 'bg-purple-500'
  },
  {
    id: 'blended',
    name: 'AI Optimized',
    description: 'Balanced approach using AI to optimize across all factors',
    icon: <BeakerIcon className="w-5 h-5" />,
    color: 'bg-orange-500'
  }
];

export default function AIScheduleGenerator({ groupId }: AIScheduleGeneratorProps) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    start_date: '',
    end_date: '',
    strategies: ['blended'],
    natural_language_prompt: '',
    include_weekends: true,
    respect_time_offs: true,
    honor_preferences: true,
    enforce_pairing_rules: true,
    max_consecutive_days: 7,
    target_coverage_percentage: 1.0,
  });

  const [generatedSchedules, setGeneratedSchedules] = useState<GeneratedSchedule[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedSchedules, setSelectedSchedules] = useState<number[]>([]);

  const handleStrategyToggle = (strategyId: string) => {
    setFormData(prev => ({
      ...prev,
      strategies: prev.strategies.includes(strategyId)
        ? prev.strategies.filter(s => s !== strategyId)
        : [...prev.strategies, strategyId]
    }));
  };

  const handleGenerate = async () => {
    if (!formData.name.trim() || !formData.start_date || !formData.end_date) {
      alert('Please fill in all required fields');
      return;
    }

    if (formData.strategies.length === 0) {
      alert('Please select at least one optimization strategy');
      return;
    }

    setIsGenerating(true);
    
    try {
      const response = await fetch(`/api/groups/${groupId}/ai-schedules/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        throw new Error('Failed to generate schedules');
      }

      const result = await response.json();
      setGeneratedSchedules(result.data || []);
      
      // Auto-select the best schedule
      if (result.data && result.data.length > 0) {
        const bestSchedule = result.data.reduce((best: any, current: any) => 
          current.overall_score > best.overall_score ? current : best
        );
        setSelectedSchedules([bestSchedule.id]);
      }
    } catch (error) {
      console.error('Error generating schedules:', error);
      alert('Failed to generate AI schedules. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600';
    if (score >= 80) return 'text-yellow-600';
    if (score >= 70) return 'text-orange-600';
    return 'text-red-600';
  };

  const getStatusBadge = (schedule: GeneratedSchedule) => {
    if (schedule.has_conflicts) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-red-700 bg-red-100 rounded-full">
          <ExclamationTriangleIcon className="w-3 h-3" />
          Has Conflicts
        </span>
      );
    }
    if (schedule.can_be_published) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-green-700 bg-green-100 rounded-full">
          <CheckCircleIcon className="w-3 h-3" />
          Ready to Publish
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-1 text-xs font-medium text-gray-700 bg-gray-100 rounded-full">
        Draft
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <SparklesIcon className="w-8 h-8 text-blue-600" />
            AI Schedule Generator
          </h1>
          <p className="text-gray-600 mt-1">
            Generate optimized schedules using AI and multiple optimization strategies
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Generation Form */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4">Schedule Parameters</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                  Schedule Name *
                </label>
                <input
                  id="name"
                  type="text"
                  value={formData.name}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., September 2025 Schedule"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              <div>
                <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <input
                  id="description"
                  type="text"
                  value={formData.description}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Optional description"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              <div>
                <label htmlFor="start_date" className="block text-sm font-medium text-gray-700 mb-1">
                  Start Date *
                </label>
                <input
                  id="start_date"
                  type="date"
                  value={formData.start_date}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData(prev => ({ ...prev, start_date: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              <div>
                <label htmlFor="end_date" className="block text-sm font-medium text-gray-700 mb-1">
                  End Date *
                </label>
                <input
                  id="end_date"
                  type="date"
                  value={formData.end_date}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData(prev => ({ ...prev, end_date: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="mt-4">
              <label htmlFor="prompt" className="block text-sm font-medium text-gray-700 mb-1">
                Natural Language Instructions (Optional)
              </label>
              <textarea
                id="prompt"
                value={formData.natural_language_prompt}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFormData(prev => ({ ...prev, natural_language_prompt: e.target.value }))}
                placeholder="e.g., 'Make sure Dr. Smith covers most weekends' or 'Balance the workload evenly between all providers'"
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Optimization Strategies */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4">Optimization Strategies</h2>
            <p className="text-gray-600 mb-4">Select one or more strategies to generate different schedule options</p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {optimizationStrategies.map((strategy) => (
                <div
                  key={strategy.id}
                  className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                    formData.strategies.includes(strategy.id)
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => handleStrategyToggle(strategy.id)}
                >
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg text-white ${strategy.color}`}>
                      {strategy.icon}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">{strategy.name}</h3>
                      <p className="text-sm text-gray-600 mt-1">{strategy.description}</p>
                    </div>
                    {formData.strategies.includes(strategy.id) && (
                      <CheckCircleIcon className="w-5 h-5 text-blue-600" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Generate Button */}
          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="w-full h-12 bg-blue-600 text-white text-lg font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isGenerating ? (
              <>
                <ArrowPathIcon className="w-5 h-5 animate-spin" />
                Generating AI Schedules...
              </>
            ) : (
              <>
                <SparklesIcon className="w-5 h-5" />
                Generate AI-Optimized Schedules
              </>
            )}
          </button>
        </div>

        {/* Generated Schedules */}
        <div className="space-y-4">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4">Generated Schedules</h2>
            
            {generatedSchedules.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <BeakerIcon className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No schedules generated yet</p>
                <p className="text-sm">Configure parameters and click generate</p>
              </div>
            ) : (
              <div className="space-y-3">
                {generatedSchedules.map((schedule) => (
                  <div
                    key={schedule.id}
                    className={`border rounded-lg p-4 cursor-pointer transition-all ${
                      selectedSchedules.includes(schedule.id)
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => setSelectedSchedules([schedule.id])}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-semibold text-gray-900">{schedule.name}</h3>
                      {getStatusBadge(schedule)}
                    </div>
                    
                    <div className="text-sm text-gray-600 mb-2">
                      <span className="capitalize">{schedule.optimization_strategy}</span> • {schedule.duration_days} days
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">Overall Score</span>
                      <span className={`font-bold text-lg ${getScoreColor(schedule.overall_score)}`}>
                        {schedule.overall_score.toFixed(1)}/100
                      </span>
                    </div>
                    
                    <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                      <div className="flex justify-between">
                        <span>Fairness:</span>
                        <span className={getScoreColor(schedule.score_breakdown.fairness)}>
                          {schedule.score_breakdown.fairness.toFixed(0)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Preferences:</span>
                        <span className={getScoreColor(schedule.score_breakdown.preferences)}>
                          {schedule.score_breakdown.preferences.toFixed(0)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Workload:</span>
                        <span className={getScoreColor(schedule.score_breakdown.workload)}>
                          {schedule.score_breakdown.workload.toFixed(0)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Coverage:</span>
                        <span className={getScoreColor(schedule.score_breakdown.coverage)}>
                          {schedule.score_breakdown.coverage.toFixed(0)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {selectedSchedules.length > 0 && (
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="font-semibold mb-3">Schedule Actions</h3>
              <div className="space-y-2">
                <button className="w-full px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200">
                  Preview Schedule
                </button>
                <button className="w-full px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200">
                  Compare Selected
                </button>
                <button className="w-full px-4 py-2 text-white bg-blue-600 rounded-md hover:bg-blue-700">
                  Edit & Publish
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
