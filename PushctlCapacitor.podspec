Pod::Spec.new do |s|
  s.name = 'PushctlCapacitor'
  s.version = '0.1.3'
  s.summary = 'Pushctl push notifications for Capacitor'
  s.license = 'MIT'
  s.homepage = 'https://github.com/Flowgistics/Pushctl-Capacitor-SDK'
  s.author = 'Pushctl'
  s.source = { :git => 'https://github.com/Flowgistics/Pushctl-Capacitor-SDK.git', :tag => "v#{s.version}" }
  s.source_files = 'ios/Sources/PushctlPlugin/**/*.{swift,h,m,c,cc,mm,cpp}'
  s.ios.deployment_target = '15.0'
  s.dependency 'Capacitor'
  s.dependency 'Pushctl', '~> 0.1.0'
  s.swift_version = '6.0'
end
