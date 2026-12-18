import React, { useState, useEffect } from 'react';
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CardContent, CardFooter } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Eye, EyeOff, Mail, Lock, ArrowRight, Loader2 } from "lucide-react";
import { useEmailVerification } from "@/hooks/useEmailVerification";
import { useGoogleOAuth } from "@/hooks/useGoogleOAuth";
import EmailVerificationAlert from "@/components/auth/EmailVerificationAlert";
import GoogleIcon from "@/components/icons/GoogleIcon";

interface SignInFormProps {
  onSuccess: () => void;
  onEmailNotConfirmed: (email: string) => void;
  onError: (message: string) => void;
  onForgotPassword: () => void;
}

const SignInForm: React.FC<SignInFormProps> = ({ 
  onSuccess, 
  onEmailNotConfirmed, 
  onError,
  onForgotPassword 
}) => {
  const { toast } = useToast();
  const { isLoading: googleLoading, loadingMessage, initiateGoogleOAuth } = useGoogleOAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showEmailVerificationAlert, setShowEmailVerificationAlert] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const { checkEmailVerified } = useEmailVerification();

  // Clear form fields when component mounts
  useEffect(() => {
    setEmail('');
    setPassword('');
  }, []);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      setLoading(true);
      
      // First check if email is verified
      const isEmailVerified = await checkEmailVerified(email);
      
      if (!isEmailVerified) {
        setUnverifiedEmail(email);
        setShowEmailVerificationAlert(true);
        toast({
          title: "Email verification required",
          description: "Please verify your email address before signing in.",
          variant: "destructive",
        });
        return;
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        if (error.code === 'email_not_confirmed') onEmailNotConfirmed(email);
        else onError('Unable to sign in. Check your details and try again.');
        return;
      }
      
      if (!data.session || !data.user?.email_confirmed_at) {
        if (data.session) await supabase.auth.signOut({ scope: 'local' });
        onEmailNotConfirmed(email);
        return;
      }
      // The session boundary verifies the actual TOTP challenge before routing.
      onSuccess();
    } catch {
      onError('Unable to sign in. Check your details and try again.');
    } finally {
      setPassword('');
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    await initiateGoogleOAuth({ mode: 'signin' });
  };

  if (showEmailVerificationAlert && unverifiedEmail) {
    return (
      <div className="space-y-4">
        <EmailVerificationAlert 
          email={unverifiedEmail}
          onVerificationSent={() => {
            toast({
              title: "Verification email sent",
              description: "Please check your email and click the verification link.",
            });
          }}
        />
        <div className="text-center">
          <Button
            variant="outline"
            onClick={() => {
              setShowEmailVerificationAlert(false);
              setUnverifiedEmail(null);
            }}
            className="w-full"
          >
            Back to Sign In
          </Button>
        </div>
      </div>
    );
  }

  const isAnyLoading = loading || googleLoading;

  return (
    <form onSubmit={handleSignIn} className="space-y-0">
      <CardContent className="space-y-6 pt-6 px-8">
        <p className="text-sm text-muted-foreground text-center">
          Administrators use an authenticator app to verify sign-in.
        </p>
        {/* Google Sign In Button */}
        <Button
          type="button"
          variant="outline"
          onClick={handleGoogleSignIn}
          disabled={isAnyLoading}
          className="w-full h-14 border-2 rounded-xl font-semibold transition-all duration-300 hover:bg-muted/50"
        >
          {googleLoading ? (
            <>
              <Loader2 className="w-5 h-5 mr-3 animate-spin" />
              {loadingMessage || 'Redirecting to Google...'}
            </>
          ) : (
            <>
              <GoogleIcon className="w-5 h-5 mr-3" />
              Continue with Google
            </>
          )}
        </Button>

        {/* Divider */}
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-border" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-4 text-muted-foreground font-medium">
              or continue with email
            </span>
          </div>
        </div>

        <div className="space-y-6">
          <div className="space-y-3">
            <Label htmlFor="email" className="text-sm font-bold text-foreground flex items-center gap-2">
              <Mail className="h-4 w-4 text-primary" />
              Email Address
            </Label>
            <div className="relative group">
              <Input
                id="email"
                type="email"
                placeholder="Enter your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isAnyLoading}
                className="h-14 pl-4 pr-4 border-2 border-border focus:border-primary rounded-xl transition-all duration-300 text-base font-medium placeholder:text-muted-foreground bg-background/80 backdrop-blur-sm hover:bg-background focus:bg-background group-hover:border-border text-foreground"
              />
            </div>
          </div>
          
          <div className="space-y-3">
            <Label htmlFor="password" className="text-sm font-bold text-foreground flex items-center gap-2">
              <Lock className="h-4 w-4 text-primary" />
              Password
            </Label>
            <div className="relative group">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={isAnyLoading}
                className="h-14 pl-4 pr-14 border-2 border-border focus:border-primary rounded-xl transition-all duration-300 text-base font-medium placeholder:text-muted-foreground bg-background/80 backdrop-blur-sm hover:bg-background focus:bg-background group-hover:border-border text-foreground"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors duration-200 p-1"
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
            
            <div className="text-right">
              <Button 
                variant="link" 
                type="button" 
                onClick={onForgotPassword}
                className="text-sm text-primary hover:text-primary/80 p-0 h-auto font-semibold transition-colors duration-200 underline-offset-4 hover:underline"
              >
                Forgot your password?
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
      
      <CardFooter className="pb-8 px-8">
        <Button 
          type="submit" 
          className="w-full h-14 bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105" 
          disabled={isAnyLoading}
        >
          {loading ? (
            <div className="flex items-center space-x-3">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Signing you in...</span>
            </div>
          ) : (
            <div className="flex items-center space-x-2">
              <span>Sign In</span>
              <ArrowRight className="h-5 w-5" />
            </div>
          )}
        </Button>
      </CardFooter>
    </form>
  );
};

export default SignInForm;
