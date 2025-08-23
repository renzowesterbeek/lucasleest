"use client";

import { Authenticator } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
	return (
		<div className="min-h-screen flex flex-col">
			{/* Text that shows above the login form */}
			<div className="text-center py-8">
				<h1 className="text-3xl font-bold text-gray-900 mb-2">Achter de boekenkast</h1>
				<p className="text-lg text-gray-600">Alleen voor beheerders</p>
			</div>
			
			<Authenticator hideSignUp={true}>
				{() => (
					<div className="flex-1">
						{children}
					</div>
				)}
			</Authenticator>
		</div>
	);
}
