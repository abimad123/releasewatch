import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { LoginPage } from '../pages/AuthPages';
import DashboardPage from '../pages/DashboardPage';
import { api } from '../api/client';

vi.mock('../api/client', () => ({ api: vi.fn() }));
const wrapper = ({ children }) => <BrowserRouter><AuthProvider>{children}</AuthProvider></BrowserRouter>;
beforeEach(() => { api.mockReset(); });

describe('Frontend core behavior', () => {
  it('validates login fields before making a request', async () => {
    render(<LoginPage/>, { wrapper });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Enter a valid email address');
    expect(api).not.toHaveBeenCalled();
  });
  it('shows login API errors and does not claim success', async () => {
    api.mockRejectedValueOnce(new Error('Invalid credentials'));
    render(<LoginPage/>, { wrapper });
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'user@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'wrong-password' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials');
  });
  it('renders dashboard counts and risk values from the API response', async () => {
    api.mockResolvedValueOnce({ data: { totalServices: 3, servicesByHealth: { healthy: 2, degraded: 1, down: 0, maintenance: 0, unknown: 0 }, totalDeployments: 4, deploymentsByStatus: { planned: 1, approved: 1, rejected: 0, deployed: 1, failed: 1, rolled_back: 0 }, deploymentRisk: { LOW: 2, MEDIUM: 1, HIGH: 1 }, totalActiveIncidents: 1, incidentsBySeverity: { critical: 0, high: 1, medium: 0, low: 0 }, recentDeployments: [], recentIncidents: [] } }).mockResolvedValueOnce({ data: [] });
    render(<BrowserRouter><DashboardPage/></BrowserRouter>);
    expect((await screen.findAllByText('3')).length).toBeGreaterThan(0);
    expect(screen.getByText('HIGH')).toBeInTheDocument();
    expect(screen.getByText('1 deployment currently classified high risk.')).toBeInTheDocument();
  });
  it('shows a retryable dashboard error on failed requests', async () => {
    api.mockRejectedValueOnce(new Error('Network unavailable'));
    render(<DashboardPage/>);
    expect(await screen.findByRole('alert')).toHaveTextContent('Network unavailable');
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });
});
