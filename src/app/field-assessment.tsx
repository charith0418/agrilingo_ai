import React from 'react';
import { router } from 'expo-router';
import FieldAssessmentScreen from '../screens/FieldAssessmentScreen';

export default function FieldAssessment() {
  return (
    <FieldAssessmentScreen
      onClose={() => router.replace('/')}
    />
  );
}