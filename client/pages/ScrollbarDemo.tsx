import React from "react";
import CryptoPageLayout from "@/components/ui/crypto-page-layout";
import { Card, CardContent } from "@/components/ui/card";

export default function ScrollbarDemo() {
  return (
    <CryptoPageLayout contentClassName="px-6 py-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-ethereum to-crypto-purple bg-clip-text text-transparent mb-4">
            Custom Scrollbar Demo
          </h1>
          <p className="text-muted-foreground text-lg">
            This page demonstrates the custom crypto-themed scrollbar. Try scrolling to see it in action!
          </p>
        </div>

        {/* Generate lots of content to make scrolling necessary */}
        {Array.from({ length: 20 }, (_, i) => (
          <Card key={i} className="glass-card">
            <CardContent className="p-6">
              <div className="flex items-center space-x-4 mb-4">
                <div className="w-12 h-12 crypto-gradient rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" viewBox="0 0 256 417" fill="none">
                    <path
                      d="M127.961 0L125.455 8.717V284.467L127.961 286.958L255.922 213.292L127.961 0Z"
                      fill="currentColor"
                      fillOpacity="0.602"
                    />
                    <path
                      d="M127.96 0L0 213.292L127.96 286.958V153.435V0Z"
                      fill="currentColor"
                    />
                  </svg>
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-ethereum">
                    Card {i + 1}
                  </h3>
                  <p className="text-muted-foreground">
                    Sample content card to demonstrate scrolling
                  </p>
                </div>
              </div>
              
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Progress:</span>
                  <span className="text-ethereum font-semibold">
                    {Math.round((i + 1) / 20 * 100)}%
                  </span>
                </div>
                
                <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                  <div 
                    className="h-full crypto-gradient transition-all duration-300"
                    style={{ width: `${(i + 1) / 20 * 100}%` }}
                  />
                </div>
                
                <p className="text-sm text-muted-foreground">
                  This is card number {i + 1}. The custom scrollbar on the right should glow with 
                  ethereum colors and match the overall crypto theme of the application. 
                  It features a gradient track and a glowing thumb that becomes more intense on hover and click.
                </p>
              </div>
            </CardContent>
          </Card>
        ))}

        <div className="text-center py-8">
          <div className="glass-card rounded-xl p-6">
            <h2 className="text-2xl font-bold text-ethereum mb-4">
              Scrollbar Features
            </h2>
            <div className="grid md:grid-cols-2 gap-4 text-sm">
              <div className="space-y-2">
                <h3 className="font-semibold text-crypto-purple">Visual Features</h3>
                <ul className="text-muted-foreground space-y-1">
                  <li>• Ethereum gradient colors</li>
                  <li>• Glass-like transparency</li>
                  <li>• Glow effects on hover</li>
                  <li>• Smooth animations</li>
                </ul>
              </div>
              <div className="space-y-2">
                <h3 className="font-semibold text-crypto-purple">Functionality</h3>
                <ul className="text-muted-foreground space-y-1">
                  <li>• Drag to scroll</li>
                  <li>• Click track to jump</li>
                  <li>• Mouse wheel support</li>
                  <li>• Auto-hide when not needed</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </CryptoPageLayout>
  );
}
