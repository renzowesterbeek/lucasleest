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
			{({ user }) => (
				<div className="min-h-screen flex flex-col">
					{/* Simple admin header */}
					<div className="bg-white shadow-sm border-b">
						<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
							<div className="py-4">
								<h1 className="text-2xl font-bold text-gray-900">Achter de boekenkast</h1>
								<p className="text-sm text-gray-600">Welkom, {user?.username}</p>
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
