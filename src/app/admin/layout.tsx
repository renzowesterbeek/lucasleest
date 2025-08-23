"use client";

import { Authenticator } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import { useEffect } from 'react';
import { configureAmplify } from '@/lib/amplify';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
	// Configure Amplify when the admin layout mounts
	useEffect(() => {
		try {
			configureAmplify();
		} catch (error) {
			console.error('Failed to configure Amplify:', error);
		}
	}, []);

	return (
		<Authenticator hideSignUp={true}>
			{({ signOut, user }) => (
				<div className="min-h-screen flex flex-col">
					{/* Header with logout option */}
					<div className="bg-white shadow-sm border-b">
						<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
							<div className="flex justify-between items-center py-4">
								<div>
									<h1 className="text-2xl font-bold text-gray-900">Achter de boekenkast</h1>
									<p className="text-sm text-gray-600">Welkom, {user?.username}</p>
								</div>
								<button
									onClick={signOut}
									className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
								>
									Uitloggen
								</button>
							</div>
						</div>
					</div>
					
					{/* Admin content */}
					<div className="flex-1 bg-gray-50">
						{children}
					</div>
				</div>
			)}
		</Authenticator>
	);
}
