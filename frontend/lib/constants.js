/**
 * lib/constants.js — App-wide constants shared across components
 */

export const SEVERITY_COLORS = {
  Low:      'bg-blue-100 text-blue-800',
  Medium:   'bg-yellow-100 text-yellow-800',
  High:     'bg-orange-100 text-orange-800',
  Critical: 'bg-red-100 text-red-800',
};

export const STATUS_COLORS = {
  Reported:     'bg-purple-100 text-purple-800',
  Assigned:     'bg-blue-100 text-blue-800',
  'In Progress': 'bg-yellow-100 text-yellow-800',
  Resolved:     'bg-green-100 text-green-800',
  Closed:       'bg-gray-100 text-gray-800',
};

export const CONDITION_COLORS = {
  Excellent: 'bg-green-100 text-green-800',
  Good:      'bg-teal-100 text-teal-800',
  Fair:      'bg-yellow-100 text-yellow-800',
  Poor:      'bg-orange-100 text-orange-800',
  Critical:  'bg-red-100 text-red-800',
};

export const ROAD_STATUS_COLORS = {
  Active:              'bg-green-100 text-green-800',
  'Under Maintenance': 'bg-yellow-100 text-yellow-800',
  Closed:              'bg-red-100 text-red-800',
};

export const INCIDENT_TYPES = [
  'Pothole', 'Crack', 'Flooding', 'Damaged Sign',
  'Broken Streetlight', 'Road Debris', 'Other',
];

export const SEVERITIES    = ['Low', 'Medium', 'High', 'Critical'];
export const STATUSES      = ['Reported', 'Assigned', 'In Progress', 'Resolved', 'Closed'];
export const CONDITIONS    = ['Excellent', 'Good', 'Fair', 'Poor', 'Critical'];
export const ROAD_TYPES    = ['Highway', 'City Road', 'Rural', 'Bridge', 'Expressway'];
export const ROLES         = ['Admin', 'Engineer', 'Inspector', 'Viewer'];

export const CHART_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'];
